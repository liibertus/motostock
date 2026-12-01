const express = require('express');
const cors = require('cors');
const prisma = require('./config/db');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const totalItems = await prisma.item.count();

    res.json({
      success: true,
      message: 'Server MotoStock & Database MySQL terhubung!',
      data: {
        database: 'motostock',
        totalItems,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal terhubung ke database MySQL',
      error: error.message,
    });
  }
});

module.exports = app;
