const express = require('express');
const router = express.Router();
const themeController = require('../controllers/themeController');

// Theme sync and fetch
router.get('/', themeController.getThemePreference);
router.put('/', themeController.updateThemePreference);

module.exports = router;
