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

    const [products, purchases30d, sales30d, returnsCount] = await Promise.all([
      prisma.products.findMany({
        include: { categories: { select: { category_name: true } } },
        orderBy: { current_stock: 'asc' },
      }),
      prisma.purchases.findMany({
        where: { purchase_date: { gte: thirtyDaysAgo } },
        include: { purchase_details: { select: { quantity_in: true } } },
      }),
      prisma.transactions.findMany({
        where: { transaction_date: { gte: thirtyDaysAgo } },
        include: { transaction_details: { select: { quantity: true } } },
      }),
      prisma.returns.count({ where: { return_date: { gte: thirtyDaysAgo } } }),
    ]);

    let totalLayakJual = 0;
    let kritisCount = 0;
    let menipisCount = 0;
    let amanCount = 0;
    const lowStockAlerts = [];

    for (const p of products) {
      totalLayakJual += p.current_stock;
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

    const barangMasuk30d = purchases30d.reduce(
      (sum, trx) => sum + trx.purchase_details.reduce((s, d) => s + d.quantity_in, 0),
      0
    );

    const barangKeluar30d = sales30d.reduce(
      (sum, trx) => sum + trx.transaction_details.reduce((s, d) => s + d.quantity, 0),
      0
    );

    const now = new Date();
    const weeklyTrend = [0, 1, 2, 3].map((idx) => {
      const end = new Date(now);
      end.setDate(now.getDate() - (3 - idx) * 7);
      const start = new Date(now);
      start.setDate(now.getDate() - (4 - idx) * 7);

      const masuk = purchases30d
        .filter((trx) => {
          const d = new Date(trx.purchase_date);
          return d >= start && d <= end;
        })
        .reduce(
          (sum, trx) => sum + trx.purchase_details.reduce((s, d) => s + d.quantity_in, 0),
          0
        );

      const keluar = sales30d
        .filter((trx) => {
          const d = new Date(trx.transaction_date);
          return d >= start && d <= end;
        })
        .reduce(
          (sum, trx) => sum + trx.transaction_details.reduce((s, d) => s + d.quantity, 0),
          0
        );

      return {
        minggu: `Minggu ${idx + 1}`,
        masuk,
        keluar,
      };
    });

    let runningStock = totalLayakJual;
    for (let i = weeklyTrend.length - 1; i >= 0; i--) {
      weeklyTrend[i].stok = Math.max(0, runningStock);
      runningStock = runningStock - weeklyTrend[i].masuk + weeklyTrend[i].keluar;
    }

    for (let i = 0; i < weeklyTrend.length; i++) {
      const prev1 = weeklyTrend[i].keluar;
      const prev2 = i > 0 ? weeklyTrend[i - 1].keluar : prev1;
      weeklyTrend[i].forecastA = Math.round((prev1 + prev2) / 2);
      weeklyTrend[i].forecastB = Math.round(weeklyTrend[i].forecastA * 1.15);
    }

    return res.json({
      success: true,
      message: 'Ringkasan dashboard berhasil diambil.',
      data: {
        cards: {
          total_sku: products.length,
          total_layak_jual: totalLayakJual,
          kritis_count: kritisCount,
          menipis_count: menipisCount,
          aman_count: amanCount,
          barang_masuk_30d: barangMasuk30d,
          total_restock_trx: purchases30d.length,
          barang_keluar_30d: barangKeluar30d,
          total_return_count: returnsCount,
        },
        stock_status_chart: [
          { name: 'Kritis', value: kritisCount },
          { name: 'Menipis', value: menipisCount },
          { name: 'Aman', value: amanCount },
        ],
        weekly_trend: weeklyTrend,
        low_stock_alerts: lowStockAlerts,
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