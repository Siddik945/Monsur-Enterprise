const pool = require("../config/db");

pool.connect().then(() => {
  console.log("Connected to database");
});

exports.createBusiness = async (req, res) => {
  try {
    const {
      date,
      side_name,
      item,
      challen_no,
      buying_quantity,
      buying_price,
      labor_cost,
      extra_cost,
      selling_quantity,
      selling_price_per_cft,
    } = req.body;

    const query = `
      INSERT INTO Business
      (date, side_name, item, challen_no, buying_quantity, buying_price, labor_cost, extra_cost, selling_quantity, selling_price_per_cft)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *
    `;

    const values = [
      date || new Date(),
      side_name,
      item,
      challen_no,
      buying_quantity,
      buying_price,
      labor_cost || 0,
      extra_cost || 0,
      selling_quantity,
      selling_price_per_cft,
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      message: "Data inserted successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server error",
    });
  }
};

exports.getSellingReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let whereClause = "";
    let values = [];

    // Apply date filter if provided
    if (startDate && endDate) {
      whereClause = `WHERE date BETWEEN $1 AND $2`;
      values = [startDate, endDate];
    }

    // 🔹 Dashboard Query
    const dashboardQuery = `
      SELECT 
        id,
        date,
        item,
        side_name,
        challen_no,
        buying_quantity,
        buying_price,
        labor_cost,
        extra_cost,
        selling_quantity,
        selling_price_per_cft,

        (buying_price * buying_quantity + labor_cost + extra_cost) AS total_buying_price,
        (selling_price_per_cft * selling_quantity) AS total_selling_price,

        (selling_price_per_cft * selling_quantity) -
        (buying_price * buying_quantity + labor_cost + extra_cost) 
        AS profit

      FROM Business
      ${whereClause}
      ORDER BY date ASC
    `;

    // 🔹 Summary Query
    const summaryQuery = `
      SELECT 
        COALESCE(SUM(selling_price_per_cft * selling_quantity), 0) AS total_sales,
        COALESCE(SUM(buying_price * buying_quantity + labor_cost + extra_cost), 0) AS total_cost,
        COALESCE(SUM(
          (selling_price_per_cft * selling_quantity) -
          (buying_price * buying_quantity + labor_cost + extra_cost)
        ), 0) AS total_profit
      FROM Business
      ${whereClause}
    `;

    // Execute both queries
    const dashboardResult = await pool.query(dashboardQuery, values);
    const summaryResult = await pool.query(summaryQuery, values);

    res.json({
      filter: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      summary: summaryResult.rows[0],
      count: dashboardResult.rows.length,
      data: dashboardResult.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

exports.clientView = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query = `
      SELECT 
        id,
        date,
        item,
        side_name,
        challen_no,
        selling_price_per_cft,
        selling_quantity,

        -- Total Selling Price
        (selling_price_per_cft * selling_quantity) AS total_selling_price

      FROM Business
    `;

    let values = [];

    // Apply date filter
    if (startDate && endDate) {
      query += ` WHERE date BETWEEN $1 AND $2`;
      values = [startDate, endDate];
    }

    query += ` ORDER BY side_name ASC, date ASC`;

    const result = await pool.query(query, values);

    res.json({
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

exports.totalPrice = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COALESCE(SUM(selling_price_per_cft * selling_quantity), 0) AS total_price
      FROM Business
    `);

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createPayment = async (req, res) => {
  try {
    const { date, method, amount } = req.body;

    const result = await pool.query(
      `INSERT INTO payments (date, method, amount)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [date, method, amount],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPayments = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query = `
      SELECT 
        id,
        date,
        method,
        amount
      FROM payments
    `;

    let values = [];

    // Apply date filter (optional)
    if (startDate && endDate) {
      query += ` WHERE date BETWEEN $1 AND $2`;
      values = [startDate, endDate];
    }

    query += ` ORDER BY date ASC`;

    const result = await pool.query(query, values);

    res.json({
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

exports.paymentSum = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_payment FROM payments`,
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const { date, side_name, item } = req.body;

    const result = await pool.query(
      `INSERT INTO orders (date, side_name, item)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [date, side_name, item],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getOrder = async (req, res) => {
  try {
    const query = `
      SELECT 
        id,
        date,
        side_name,
        item
      FROM orders
      ORDER BY id DESC
    `;

    const result = await pool.query(query);

    res.json({
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const query = `DELETE FROM orders WHERE id = $1 RETURNING *`;

    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json({
      message: "Order deleted successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateStrike = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_done } = req.body;

    const result = await pool.query(
      "UPDATE orders SET is_done = $1 WHERE id = $2 RETURNING *",
      [is_done, id],
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Update failed ❌" });
  }
};
