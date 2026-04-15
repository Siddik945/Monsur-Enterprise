const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");

router.post("/create", userController.createBusiness);
router.get("/sellingReport", userController.getSellingReport);
router.get("/clientView", userController.clientView);
router.get("/totalPrice", userController.totalPrice);

router.post("/createPayment", userController.createPayment);
router.get("/getPayments", userController.getPayments);
router.get("/paymentSum", userController.paymentSum);

router.post("/createOrder", userController.createOrder);
router.get("/orders", userController.getOrder);
router.delete("/orders/:id", userController.deleteOrder);
router.patch("/orders/strike/:id", updateStrike);

module.exports = router;
