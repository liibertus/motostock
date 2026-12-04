const prisma = require('../config/db');

const ACCENT_TO_DB = {
  'Oranye MotoStock': 'Oranye_MotoStock',
  'Biru MotoStock': 'Biru_MotoStock',
  'Hijau MotoStock': 'Hijau_MotoStock',
};

const ACCENT_FROM_DB = {
  Oranye_MotoStock: 'Oranye MotoStock',
  Biru_MotoStock: 'Biru MotoStock',
  Hijau_MotoStock: 'Hijau MotoStock',
};

const mapRowToFrontend = (row) => ({
  themeMode: row?.theme_mode === 'dark' ? 'gelap' : 'terang',
  accentColor: ACCENT_FROM_DB[row?.accent_color] || 'Oranye MotoStock',
  showDashboardChart: row?.show_dashboard_charts ?? true,
  language: row?.system_language === 'English' ? 'English' : 'Indonesia',
  dateFormat: row?.date_format || 'DD/MM/YYYY',
  timeFormat: row?.time_format || '24 Jam',
  logoUrl: row?.logo_url || '',
});

// GET /api/settings/branding (Public untuk Login & Register)
exports.getBranding = async (req, res) => {
  try {
    const latest = await prisma.user_settings.findFirst({
      where: { logo_url: { not: null } },
      orderBy: { updated_at: 'desc' },
      select: { logo_url: true, app_name: true },
    });
    return res.json({
      success: true,
      data: {
        logoUrl: latest?.logo_url || '',
        appName: latest?.app_name || 'MotoStock',
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/settings
exports.getSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    let setting = await prisma.user_settings.findUnique({
      where: { user_id: userId },
    });

    if (!setting) {
      setting = await prisma.user_settings.create({
        data: { user_id: userId },
      });
    }

    return res.json({
      success: true,
      data: mapRowToFrontend(setting),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/settings
exports.updateSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      themeMode,
      accentColor,
      showDashboardChart,
      language,
      dateFormat,
      timeFormat,
      logoUrl,
    } = req.body;

    const payload = {
      theme_mode: themeMode === 'gelap' ? 'dark' : 'light',
      accent_color: ACCENT_TO_DB[accentColor] || 'Oranye_MotoStock',
      show_dashboard_charts: Boolean(showDashboardChart),
      system_language: language === 'English' ? 'English' : 'Indonesia',
      date_format: dateFormat || 'DD/MM/YYYY',
      time_format: timeFormat || '24 Jam',
      logo_url: logoUrl || null,
      updated_at: new Date(),
    };

    const updated = await prisma.user_settings.upsert({
      where: { user_id: userId },
      update: payload,
      create: { user_id: userId, ...payload },
    });

    if (logoUrl !== undefined) {
      await prisma.user_settings.updateMany({
        data: { logo_url: logoUrl || null },
      });
    }

    return res.json({
      success: true,
      message: 'Pengaturan berhasil disimpan ke database.',
      data: mapRowToFrontend(updated),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};