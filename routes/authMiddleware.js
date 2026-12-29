// Yetkilendirme Ara Katmanı (Middleware): Giriş ve kullanıcı rolü kontrolü

// Kullanıcının oturum açıp açmadığını kontrol eder
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Bu işlem için giriş yapmanız gerekmektedir.' });
  }
  next();
}

// Kullanıcının rolünü ('cook' veya 'customer') kontrol eder
function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'Bu işlem için giriş yapmanız gerekmektedir.' });
    }
    if (req.session.user.role !== role) {
      return res.status(403).json({ error: 'Bu işlem için yetkiniz bulunmamaktadır.' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
