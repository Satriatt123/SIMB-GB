const express = require('express');
const volcanoController = require('../controllers/volcanoController');
const advisoryController = require('../controllers/advisoryController');

const router = express.Router();

router.get('/health', volcanoController.getHealth);
router.get('/volcanoes', volcanoController.getVolcanoes);
router.get('/volcanoes/:id/telemetry', volcanoController.getVolcanoTelemetry);
router.get('/volcanoes/:id/evacuation', volcanoController.getVolcanoEvacuation);
router.patch('/volcanoes/:id/status', volcanoController.patchVolcanoStatus);
router.get('/advisories/bmkg', advisoryController.getBmkgAdvisories);

module.exports = router;
