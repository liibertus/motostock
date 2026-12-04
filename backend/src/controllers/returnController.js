const { z } = require('zod');
const prisma = require('../config/db');
const generateRefCode = require('../utils/generateRefCode');

const returnSchema = z.object({
  return_source: z.enum(['sale', 'purchase']).optional().default('sale'),
  resolution_type: z.enum(['refund', 'replace']).optional().default('refund'),
  transaction_id: z.coerce.number().int().positive().optional().nullable(),
  purchase_id: z.coerce.number().int().positive().optional().nullable(),
  return_reason: z.string().min(2, 'Alasan retur wajib diisi'),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity_returned: z.coerce.number().int().positive('Jumlah retur minimal 1'),
        item_condition: z.enum(['good', 'damaged', 'defective']),
      })
    )
    .min(1, 'Minimal 1 barang diretur'),
});

// GET /api/returns
exports.getReturns = async (req, res) => {
  try {
    const returns = await prisma.returns.findMany({
      include: {
        transactions: {
          select: {
            transaction_id: true,
            invoice_number: true,
            customers: { select: { customer_name: true } },
          },
        },
        purchases: {
          select: {
            purchase_id: true,
            po_number: true,
            suppliers: { select: { supplier_name: true } },
          },
        },
        users: { select: { user_id: true, full_name: true, username: true } },
        return_details: {
          include: {
            products: { select: { sku_code: true, product_name: true, unit: true } },
          },
        },
      },
      orderBy: { return_id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Data retur barang berhasil diambil.',
      data: returns,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/returns
exports.createReturn = async (req, res) => {
  try {
    const parsed = returnSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const {
      return_source,
      resolution_type,
      transaction_id,
      purchase_id,
      return_reason,
      items,
    } = parsed.data;

    if (return_source === 'sale' && !transaction_id) {
      return res.status(400).json({
        success: false,
        message: 'No. Invoice penjualan asal wajib dipilih untuk retur penjualan.',
      });
    }
    if (return_source === 'purchase' && !purchase_id) {
      return res.status(400).json({
        success: false,
        message: 'No. PO pembelian asal wajib dipilih untuk retur ke supplier.',
      });
    }

    const return_number = generateRefCode('RTN');

    const result = await prisma.$transaction(async (tx) => {
      let total_refund = 0;
      const detailRows = [];

      for (const item of items) {
        const product = await tx.products.findUnique({ where: { product_id: item.product_id } });
        if (!product) {
          throw new Error(`Barang ID ${item.product_id} tidak ditemukan.`);
        }

        if (
          return_source === 'sale' &&
          resolution_type === 'replace' &&
          product.current_stock < item.quantity_returned
        ) {
          throw new Error(
            `Stok layak ${product.product_name} tidak cukup untuk tukar barang baru (tersisa ${product.current_stock}).`
          );
        }

        if (
          return_source === 'purchase' &&
          resolution_type === 'refund' &&
          item.item_condition === 'good' &&
          product.current_stock < item.quantity_returned
        ) {
          throw new Error(
            `Stok layak ${product.product_name} tidak cukup untuk dikembalikan ke supplier (tersisa ${product.current_stock}).`
          );
        }

        const unitVal =
          return_source === 'purchase'
            ? Number(product.purchase_price || 0)
            : Number(product.selling_price || 0);

        const subtotal_refund =
          resolution_type === 'refund' ? unitVal * item.quantity_returned : 0;
        total_refund += subtotal_refund;

        detailRows.push({
          product_id: item.product_id,
          quantity_returned: item.quantity_returned,
          item_condition: item.item_condition,
          subtotal_refund,
        });
      }

      const ret = await tx.returns.create({
        data: {
          return_number,
          return_source,
          resolution_type,
          transaction_id: return_source === 'sale' ? Number(transaction_id) : null,
          purchase_id: return_source === 'purchase' ? Number(purchase_id) : null,
          user_id: req.user.id,
          return_date: new Date(),
          return_reason,
          total_refund,
          status: 'completed',
          return_details: {
            create: detailRows,
          },
        },
        include: {
          transactions: {
            select: {
              invoice_number: true,
              customers: { select: { customer_name: true } },
            },
          },
          purchases: {
            select: {
              po_number: true,
              suppliers: { select: { supplier_name: true } },
            },
          },
          return_details: {
            include: { products: { select: { sku_code: true, product_name: true, unit: true } } },
          },
        },
      });

      for (const d of detailRows) {
        const isGood = d.item_condition === 'good';
        let updateData = { updated_at: new Date() };
        let qtyChange = 0;

        if (return_source === 'sale') {
          if (resolution_type === 'replace') {
            // Tukar barang baru: stok layak keluar untuk pengganti, barang retur masuk karantina jika rusak
            updateData = isGood
              ? { updated_at: new Date() } // 1 layak masuk, 1 layak keluar -> net 0
              : {
                  current_stock: { decrement: d.quantity_returned },
                  damaged_stock: { increment: d.quantity_returned },
                  updated_at: new Date(),
                };
            qtyChange = isGood ? 0 : -d.quantity_returned;
          } else {
            // Refund penjualan
            updateData = isGood
              ? { current_stock: { increment: d.quantity_returned }, updated_at: new Date() }
              : { damaged_stock: { increment: d.quantity_returned }, updated_at: new Date() };
            qtyChange = isGood ? d.quantity_returned : 0;
          }
        } else {
          // Retur ke supplier (purchase)
          if (resolution_type === 'replace') {
            // Supplier ganti barang baru -> jika ambil dari stok rusak, kurangi damaged_stock; stok layak tetap
            if (!isGood) {
              const prod = await tx.products.findUnique({ where: { product_id: d.product_id } });
              const decDamaged = Math.min(prod?.damaged_stock || 0, d.quantity_returned);
              if (decDamaged > 0) {
                updateData = { damaged_stock: { decrement: decDamaged }, updated_at: new Date() };
              }
            }
            qtyChange = 0;
          } else {
            // Refund dari supplier -> barang dikembalikan ke supplier
            if (isGood) {
              updateData = { current_stock: { decrement: d.quantity_returned }, updated_at: new Date() };
              qtyChange = -d.quantity_returned;
            } else {
              const prod = await tx.products.findUnique({ where: { product_id: d.product_id } });
              const decDamaged = Math.min(prod?.damaged_stock || 0, d.quantity_returned);
              if (decDamaged > 0) {
                updateData = { damaged_stock: { decrement: decDamaged }, updated_at: new Date() };
              }
              qtyChange = 0;
            }
          }
        }

        const updatedProduct = await tx.products.update({
          where: { product_id: d.product_id },
          data: updateData,
        });

        await tx.stock_logs.create({
          data: {
            product_id: d.product_id,
            user_id: req.user.id,
            movement_type: 'return',
            quantity_change: qtyChange,
            stock_after: updatedProduct.current_stock,
            reference_code: return_number,
            notes: `Retur ${return_source === 'purchase' ? 'Pembelian' : 'Penjualan'} (${resolution_type === 'replace' ? 'Ganti Baru' : 'Refund'} • ${d.item_condition}): ${return_reason}`,
          },
        });
      }

      return ret;
    });

    return res.status(201).json({
      success: true,
      message: 'Retur barang berhasil diproses.',
      data: result,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};