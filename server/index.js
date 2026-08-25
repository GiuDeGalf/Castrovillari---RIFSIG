require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');

const { router: reportsRouter } = require('./routes/reports');
const { router: authRouter } = require('./auth');
const adminReportsRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'cambia-questo-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/reports', reportsRouter);
app.use('/api/admin', authRouter);
app.use('/api/admin/reports', adminReportsRouter);

app.listen(PORT, () => {
  console.log(`Server avviato su http://localhost:${PORT}`);
});
