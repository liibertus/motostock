const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../config/db');

const ROLE_LABELS = {
  admin: 'Admin Utama',
  warehouse: 'Admin Gudang',
  cashier: 'Kasir Operasional',
};

const createUserSchema = z.object({
  full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter'),
  username: z
    .string()
    .trim()
    .min(3, 'Username minimal 3 karakter')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username hanya boleh huruf, angka, titik, strip, atau underscore'),
  email: z.string().trim().email('Format email tidak valid').optional().or(z.literal('')),
  phone_number: z.string().trim().optional().or(z.literal('')),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  role: z.enum(['admin', 'warehouse', 'cashier']),
  branch_name: z.string().trim().optional().or(z.literal('')),
  active_location: z.string().trim().optional().or(z.literal('')),
  status: z.enum(['Aktif', 'Nonaktif']).optional(),
});

const updateUserSchema = z.object({
  full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter'),
  email: z.string().trim().email('Format email tidak valid').optional().or(z.literal('')),
  phone_number: z.string().trim().optional().or(z.literal('')),
  password: z.string().min(6, 'Password minimal 6 karakter').optional().or(z.literal('')),
  role: z.enum(['admin', 'warehouse', 'cashier']),
  branch_name: z.string().trim().optional().or(z.literal('')),
  active_location: z.string().trim().optional().or(z.literal('')),
  status: z.enum(['Aktif', 'Nonaktif']),
});

const safeUserSelect = {
  user_id: true,
  full_name: true,
  username: true,
  email: true,
  phone_number: true,
  role: true,
  role_label: true,
  branch_name: true,
  status: true,
  active_location: true,
  created_at: true,
};

const getCurrentUserId = (req) => Number(req.user?.user_id || req.user?.id || 0);

// GET /api/users
const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      select: safeUserSelect,
      orderBy: { created_at: 'desc' },
    });

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar user.',
      error: error.message,
    });
  }
};

// POST /api/users
const createUser = async (req, res) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Data user tidak valid.',
      });
    }

    const data = parsed.data;
    const cleanEmail = data.email ? data.email.toLowerCase() : null;

    const existingUsername = await prisma.users.findUnique({
      where: { username: data.username },
    });
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: `Username "${data.username}" sudah digunakan.`,
      });
    }

    if (cleanEmail) {
      const existingEmail = await prisma.users.findUnique({
        where: { email: cleanEmail },
      });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: `Email "${cleanEmail}" sudah terdaftar.`,
        });
      }
    }

    const password_hash = await bcrypt.hash(data.password, 10);

    const created = await prisma.users.create({
      data: {
        full_name: data.full_name,
        username: data.username,
        email: cleanEmail,
        phone_number: data.phone_number || null,
        password_hash,
        role: data.role,
        role_label: ROLE_LABELS[data.role] || 'Admin Gudang',
        branch_name: data.branch_name || 'Gudang Utama MotoStock',
        active_location: data.active_location || 'Padang',
        status: data.status || 'Aktif',
      },
      select: safeUserSelect,
    });

    const actorId = getCurrentUserId(req);
    if (actorId) {
      await prisma.user_activity_logs.create({
        data: {
          user_id: actorId,
          activity_type: 'profile',
          description: `Menambahkan user baru: ${created.full_name} (${created.role_label})`,
          location: 'Padang (WIB)',
          created_at: new Date(),
        },
      });
    }

    res.status(201).json({
      success: true,
      message: `User ${created.full_name} berhasil ditambahkan.`,
      data: created,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan user baru.',
      error: error.message,
    });
  }
};

// PUT /api/users/:id
const updateUser = async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ success: false, message: 'ID user tidak valid.' });
    }

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Data perubahan user tidak valid.',
      });
    }

    const existing = await prisma.users.findUnique({
      where: { user_id: targetId },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    const data = parsed.data;
    const actorId = getCurrentUserId(req);

    if (actorId === targetId) {
      if (data.role !== 'admin') {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat menurunkan peran akun Anda sendiri.',
        });
      }
      if (data.status !== 'Aktif') {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
        });
      }
    }

    const cleanEmail = data.email ? data.email.toLowerCase() : null;
    if (cleanEmail && cleanEmail !== existing.email) {
      const emailOwner = await prisma.users.findUnique({
        where: { email: cleanEmail },
      });
      if (emailOwner && emailOwner.user_id !== targetId) {
        return res.status(400).json({
          success: false,
          message: `Email "${cleanEmail}" sudah digunakan user lain.`,
        });
      }
    }

    const updatePayload = {
      full_name: data.full_name,
      email: cleanEmail,
      phone_number: data.phone_number || null,
      role: data.role,
      role_label: ROLE_LABELS[data.role] || 'Admin Gudang',
      branch_name: data.branch_name || 'Gudang Utama MotoStock',
      active_location: data.active_location || 'Padang',
      status: data.status,
    };

    if (data.password && data.password.trim().length > 0) {
      updatePayload.password_hash = await bcrypt.hash(data.password, 10);
    }

    const updated = await prisma.users.update({
      where: { user_id: targetId },
      data: updatePayload,
      select: safeUserSelect,
    });

    if (actorId) {
      await prisma.user_activity_logs.create({
        data: {
          user_id: actorId,
          activity_type: 'profile',
          description: `Memperbarui akun ${updated.full_name} (${updated.role_label} - ${updated.status})`,
          location: 'Padang (WIB)',
          created_at: new Date(),
        },
      });
    }

    res.json({
      success: true,
      message: `Data user ${updated.full_name} berhasil diperbarui.`,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal memperbarui data user.',
      error: error.message,
    });
  }
};

// PATCH /api/users/:id/status
const toggleUserStatus = async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ success: false, message: 'ID user tidak valid.' });
    }

    const actorId = getCurrentUserId(req);
    if (actorId === targetId) {
      return res.status(400).json({
        success: false,
        message: 'Anda tidak dapat menonaktifkan akun yang sedang Anda gunakan.',
      });
    }

    const existing = await prisma.users.findUnique({
      where: { user_id: targetId },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    const nextStatus = existing.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    const updated = await prisma.users.update({
      where: { user_id: targetId },
      data: { status: nextStatus },
      select: safeUserSelect,
    });

    if (actorId) {
      await prisma.user_activity_logs.create({
        data: {
          user_id: actorId,
          activity_type: 'profile',
          description: `Mengubah status ${updated.full_name} menjadi ${nextStatus}`,
          location: 'Padang (WIB)',
          created_at: new Date(),
        },
      });
    }

    res.json({
      success: true,
      message: `Status user ${updated.full_name} diubah menjadi ${nextStatus}.`,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengubah status user.',
      error: error.message,
    });
  }
};

// DELETE /api/users/:id
const deleteUser = async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ success: false, message: 'ID user tidak valid.' });
    }

    const actorId = getCurrentUserId(req);
    if (actorId === targetId) {
      return res.status(400).json({
        success: false,
        message: 'Anda tidak dapat menghapus akun Anda sendiri.',
      });
    }

    const existing = await prisma.users.findUnique({
      where: { user_id: targetId },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    await prisma.users.delete({
      where: { user_id: targetId },
    });

    if (actorId) {
      await prisma.user_activity_logs.create({
        data: {
          user_id: actorId,
          activity_type: 'profile',
          description: `Menghapus akun user ${existing.full_name} (${existing.username})`,
          location: 'Padang (WIB)',
          created_at: new Date(),
        },
      });
    }

    res.json({
      success: true,
      message: `User ${existing.full_name} berhasil dihapus.`,
    });
  } catch (error) {
    if (error.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message:
          'User ini sudah memiliki riwayat transaksi di sistem. Ubah statusnya menjadi Nonaktif sebagai gantinya.',
      });
    }
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus user.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser,
};