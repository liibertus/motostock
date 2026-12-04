const prisma = require('../config/db');

const getStockStatus = (current, min) => {
  if (current <= Math.floor(min / 2) || current === 0) return 'Kritis';
  if (current <= min) return 'Menipis';
  return 'Aman';
};

// GET /api/dashboard/summary
exports.getDashboardSummary = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      products,
      purchases30d,
      sales30d,
      returnsCount,
      totalSuppliers,
      recentLogs,
    ] = await Promise.all([
      prisma.products.findMany({
        include: { categories: { select: { category_name: true } } },
        orderBy: { current_stock: 'asc' },
      }),
      prisma.purchases.findMany({
        where: { purchase_date: { gte: thirtyDaysAgo } },
        include: {
          purchase_details: {
            include: {
              products: {
                select: {
                  product_id: true,
                  sku_code: true,
                  product_name: true,
                  vehicle_type: true,
                  unit: true,
                  categories: { select: { category_name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.transactions.findMany({
        where: { transaction_date: { gte: thirtyDaysAgo } },
        include: {
          transaction_details: {
            include: {
              products: {
                select: {
                  product_id: true,
                  sku_code: true,
                  product_name: true,
                  vehicle_type: true,
                  unit: true,
                  categories: { select: { category_name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.returns.count({ where: { return_date: { gte: thirtyDaysAgo } } }),
      prisma.suppliers.count(),
      prisma.stock_logs.findMany({
        include: {
          products: { select: { sku_code: true, product_name: true, unit: true } },
          users: { select: { full_name: true, username: true } },
        },
        orderBy: { stock_log_id: 'desc' },
        take: 6,
      }),
    ]);

    let totalLayakJual = 0;
    let totalDamagedStock = 0;
    let kritisCount = 0;
    let menipisCount = 0;
    let amanCount = 0;
    const lowStockAlerts = [];

    for (const p of products) {
      totalLayakJual += p.current_stock;
      totalDamagedStock += p.damaged_stock;
      const status = getStockStatus(p.current_stock, p.minimum_stock);
      if (status === 'Kritis') kritisCount++;
      else if (status === 'Menipis') menipisCount++;
      else amanCount++;

      if (status === 'Kritis' || status === 'Menipis') {
        lowStockAlerts.push({
          product_id: p.product_id,
          sku_code: p.sku_code,
          product_name: p.product_name,
          vehicle_type: p.vehicle_type,
          current_stock: p.current_stock,
          damaged_stock: p.damaged_stock,
          minimum_stock: p.minimum_stock,
          status,
        });
      }
    }

    // Hitung barang & jenis barang paling sering terbeli dari supplier (30 hari)
    const purchasedProductMap = {};
    const typeTrendMap = {};
    let totalPurchaseCost30d = 0;

    const barangMasuk30d = purchases30d.reduce((sum, trx) => {
      totalPurchaseCost30d += Number(trx.total_cost || 0);
      return (
        sum +
        trx.purchase_details.reduce((s, d) => {
          const qty = Number(d.quantity_in || 0);
          const prod = d.products;
          if (prod) {
            const key = prod.sku_code;
            if (!purchasedProductMap[key]) {
              purchasedProductMap[key] = {
                sku_code: prod.sku_code,
                product_name: prod.product_name,
                vehicle_type: prod.vehicle_type || 'Universal',
                category_name: prod.categories?.category_name || '-',
                qty_purchased: 0,
              };
            }
            purchasedProductMap[key].qty_purchased += qty;

            const tipe = prod.vehicle_type || 'Universal';
            if (!typeTrendMap[tipe]) {
              typeTrendMap[tipe] = { type: tipe, terjual: 0, terbeli: 0 };
            }
            typeTrendMap[tipe].terbeli += qty;
          }
          return s + qty;
        }, 0)
      );
    }, 0);

    // Hitung barang & jenis barang paling sering terjual (30 hari)
    const soldProductMap = {};
    let totalSalesRevenue30d = 0;

    const barangKeluar30d = sales30d.reduce((sum, trx) => {
      totalSalesRevenue30d += Number(trx.total_amount || 0);
      return (
        sum +
        trx.transaction_details.reduce((s, d) => {
          const qty = Number(d.quantity || 0);
          const prod = d.products;
          if (prod) {
            const key = prod.sku_code;
            if (!soldProductMap[key]) {
              soldProductMap[key] = {
                sku_code: prod.sku_code,
                product_name: prod.product_name,
                vehicle_type: prod.vehicle_type || 'Universal',
                category_name: prod.categories?.category_name || '-',
                qty_sold: 0,
              };
            }
            soldProductMap[key].qty_sold += qty;

            const tipe = prod.vehicle_type || 'Universal';
            if (!typeTrendMap[tipe]) {
              typeTrendMap[tipe] = { type: tipe, terjual: 0, terbeli: 0 };
            }
            typeTrendMap[tipe].terjual += qty;
          }
          return s + qty;
        }, 0)
      );
    }, 0);

    const topSoldProducts = Object.values(soldProductMap)
      .sort((a, b) => b.qty_sold - a.qty_sold)
      .slice(0, 6);

    const topPurchasedProducts = Object.values(purchasedProductMap)
      .sort((a, b) => b.qty_purchased - a.qty_purchased)
      .slice(0, 6);

    const trendingByType = Object.values(typeTrendMap).sort(
      (a, b) => b.terjual + b.terbeli - (a.terjual + a.terbeli)
    );

    return res.json({
      success: true,
      message: 'Ringkasan dashboard berhasil diambil.',
      data: {
        cards: {
          total_sku: products.length,
          total_layak_jual: totalLayakJual,
          total_damaged_stock: totalDamagedStock,
          kritis_count: kritisCount,
          menipis_count: menipisCount,
          aman_count: amanCount,
          barang_masuk_30d: barangMasuk30d,
          total_restock_trx: purchases30d.length,
          total_purchase_cost_30d: totalPurchaseCost30d,
          barang_keluar_30d: barangKeluar30d,
          total_sales_trx: sales30d.length,
          total_sales_revenue_30d: totalSalesRevenue30d,
          total_return_count: returnsCount,
          total_suppliers: totalSuppliers,
        },
        stock_status_chart: [
          { name: 'Kritis', value: kritisCount },
          { name: 'Menipis', value: menipisCount },
          { name: 'Aman', value: amanCount },
        ],
        trending_by_type: trendingByType,
        top_sold_products: topSoldProducts,
        top_purchased_products: topPurchasedProducts,
        low_stock_alerts: lowStockAlerts,
        recent_stock_logs: recentLogs,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/dashboard/forecasting
exports.getForecasting = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [products, salesDetails] = await Promise.all([
      prisma.products.findMany({
        include: {
          suppliers: { select: { supplier_id: true, supplier_name: true, lead_time_days: true } },
        },
      }),
      prisma.transaction_details.findMany({
        where: {
          transactions: { transaction_date: { gte: thirtyDaysAgo } },
        },
        select: { product_id: true, quantity: true },
      }),
    ]);

    const soldMap = {};
    for (const d of salesDetails) {
      soldMap[d.product_id] = (soldMap[d.product_id] || 0) + d.quantity;
    }

    const forecastList = products.map((p) => {
      const totalSold30d = soldMap[p.product_id] || 0;
      const calculatedAvg = totalSold30d > 0 ? totalSold30d / 30 : Number(p.moving_avg_daily);
      const movAvgDaily = Number(calculatedAvg.toFixed(2));

      const estimatedDaysLeft =
        movAvgDaily > 0 ? Math.floor(p.current_stock / movAvgDaily) : 999;

      const leadTime = p.suppliers?.lead_time_days || 3;
      const targetDays = leadTime + 14;
      const neededStock = Math.ceil(movAvgDaily * targetDays) + p.minimum_stock;
      const suggestedReorderQty = Math.max(0, neededStock - p.current_stock);

      let priority = 'Aman';
      if (estimatedDaysLeft <= leadTime + 2) priority = 'Segera';
      else if (estimatedDaysLeft <= 7) priority = 'Pantau';

      return {
        product_id: p.product_id,
        sku_code: p.sku_code,
        product_name: p.product_name,
        unit: p.unit,
        current_stock: p.current_stock,
        minimum_stock: p.minimum_stock,
        lead_time_days: leadTime,
        supplier_name: p.suppliers?.supplier_name || '-',
        total_sold_30d: totalSold30d,
        moving_avg_daily: movAvgDaily,
        estimated_days_left: estimatedDaysLeft,
        suggested_reorder_qty: suggestedReorderQty,
        velocity: movAvgDaily >= 1 ? 'Fast-Moving' : 'Slow-Moving',
        priority,
      };
    });

    forecastList.sort((a, b) => a.estimated_days_left - b.estimated_days_left);

    return res.json({
      success: true,
      message: 'Prediksi kebutuhan stok (Moving Average) berhasil dihitung.',
      data: forecastList,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/dashboard/stock-logs
exports.getStockLogs = async (req, res) => {
  try {
    const logs = await prisma.stock_logs.findMany({
      include: {
        products: { select: { sku_code: true, product_name: true, unit: true } },
        users: { select: { full_name: true, username: true } },
      },
      orderBy: { stock_log_id: 'desc' },
      take: 50,
    });

    return res.json({
      success: true,
      message: 'Log mutasi stok berhasil diambil.',
      data: logs,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
// GET /api/dashboard/activity-logs
exports.getActivityLogs = async (req, res) => {
  try {
    const isAdmin = req.user?.role === "admin";
    const logs = await prisma.user_activity_logs.findMany({
      where: isAdmin ? undefined : { user_id: Number(req.user?.user_id || req.user?.id) },
      include: {
        users: { select: { full_name: true, username: true, role_label: true } },
      },
      orderBy: { activity_id: "desc" },
      take: 100,
    });
    return res.json({ success: true, message: "Log aktivitas berhasil diambil.", data: logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
