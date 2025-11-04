const express = require('express');
const { MongoClient, ServerApiVersion } = require('mongodb');
const cors = require('cors');
const axios = require('axios');

require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Constants
const uri = process.env.MONGODB_URI;
const googleSheetsUrl = 'https://script.google.com/macros/s/AKfycby-MU58wTd89CPkQ5OBdjW0wtlgFnriwXNsOt2KZhxcOBObTqKXmvfiDobXhZo0UgCVLQ/exec';

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");

    const db = client.db("tokopercetakan21_db");
    const transactionsCollection = db.collection("transactions");
    const ordersCollection = db.collection("orders");
    const expensesCollection = db.collection("expenses");
    const shiftsCollection = db.collection("shifts");

    // --- API Endpoints ---

    // Test endpoint
    app.get('/', (req, res) => {
      res.send('Hello from tokopercetakan21 backend!');
    });

    // Endpoint for adding a transaction
    app.post('/api/transactions', async (req, res) => {
      const transactionData = req.body;
      console.log('Received transaction data:', transactionData);

      try {
        // 1. Save to MongoDB
        const mongoResult = await transactionsCollection.insertOne(transactionData);
        console.log('Transaction saved to MongoDB:', mongoResult.insertedId);

        // Respond to client immediately for a fast UI experience
        res.status(201).json({ 
          message: 'Transaction saved to MongoDB successfully', 
          mongoId: mongoResult.insertedId 
        });

        // 2. Forward to Google Sheets (fire and forget)
        console.log('Forwarding transaction to Google Sheets...');
        axios.post(googleSheetsUrl, {
          action: 'addTransaction',
          data: transactionData
        }, { headers: { 'Content-Type': 'application/json' } })
        .then(response => {
          console.log('Successfully forwarded transaction to Google Sheets.');
        })
        .catch(error => {
          // This error is logged on the server, but the client has already received a success response.
          console.error('Error forwarding transaction to Google Sheets:', error.message);
        });

      } catch (error) {
        console.error('Error processing transaction:', error);
        res.status(500).json({ message: 'Error saving transaction', error });
      }
    });

    // Endpoint for getting all transactions
    app.get('/api/transactions', async (req, res) => {
      try {
        const transactions = await transactionsCollection.find({}).sort({ timestamp: -1 }).toArray();
        res.status(200).json(transactions);
      } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ message: 'Error fetching transactions', error });
      }
    });

    // Endpoint for adding a complex order
    app.post('/api/orders', async (req, res) => {
      const orderData = req.body;
      console.log('Received order data:', orderData);
      try {
        // 1. Save to MongoDB
        const mongoResult = await ordersCollection.insertOne(orderData);
        console.log('Order saved to MongoDB:', mongoResult.insertedId);

        // Respond to client for a fast UI
        res.status(201).json({ 
          message: 'Order saved to MongoDB successfully', 
          mongoId: mongoResult.insertedId 
        });

        // 2. Forward to Google Sheets (fire and forget)
        console.log('Forwarding order to Google Sheets...');
        axios.post(googleSheetsUrl, {
          action: 'addOrder', // Correct action for complex orders
          data: orderData
        }, { headers: { 'Content-Type': 'application/json' } })
        .then(response => {
          console.log('Successfully forwarded order to Google Sheets.');
        })
        .catch(error => {
          console.error('Error forwarding order to Google Sheets:', error.message);
        });

      } catch (error) {
        console.error('Error saving order:', error);
        res.status(500).json({ message: 'Error saving order', error });
      }
    });

    // Endpoint for getting all orders
    app.get('/api/orders', async (req, res) => {
      try {
        const orders = await ordersCollection.find({}).sort({ timestamp: -1 }).toArray();
        res.status(200).json(orders);
      } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error fetching orders', error });
      }
    });

    // Endpoint for adding an expense
    app.post('/api/expenses', async (req, res) => {
      const expenseData = req.body;
      console.log('Received expense data:', expenseData);
      try {
        // 1. Save to MongoDB
        const mongoResult = await expensesCollection.insertOne(expenseData);
        console.log('Expense saved to MongoDB:', mongoResult.insertedId);

        // Respond to client
        res.status(201).json({ 
          message: 'Expense saved to MongoDB successfully', 
          mongoId: mongoResult.insertedId 
        });

        // 2. Forward to Google Sheets
        console.log('Forwarding expense to Google Sheets...');
        axios.post(googleSheetsUrl, {
          action: 'addExpense',
          data: expenseData
        }, { headers: { 'Content-Type': 'application/json' } })
        .then(response => {
          console.log('Successfully forwarded expense to Google Sheets.');
        })
        .catch(error => {
          console.error('Error forwarding expense to Google Sheets:', error.message);
        });

      } catch (error) {
        console.error('Error saving expense:', error);
        res.status(500).json({ message: 'Error saving expense', error });
      }
    });

    // Endpoint for shifts
    app.post('/api/shifts', async (req, res) => {
      const shiftData = req.body;
      console.log('Received shift data:', shiftData);
      try {
        // 1. Save to MongoDB
        const mongoResult = await shiftsCollection.insertOne(shiftData.data);
        console.log('Shift data saved to MongoDB:', mongoResult.insertedId);

        // Respond to client
        res.status(201).json({ 
          message: 'Shift data saved to MongoDB successfully', 
          mongoId: mongoResult.insertedId 
        });

        // 2. Forward to Google Sheets
        console.log('Forwarding shift data to Google Sheets...');
        axios.post(googleSheetsUrl, shiftData, { headers: { 'Content-Type': 'application/json' } })
        .then(response => {
          console.log('Successfully forwarded shift data to Google Sheets.');
        })
        .catch(error => {
          console.error('Error forwarding shift data to Google Sheets:', error.message);
        });

      } catch (error) {
        console.error('Error saving shift data:', error);
        res.status(500).json({ message: 'Error saving shift data', error });
      }
    });


  } finally {
    // We don't call await client.close() here to keep the connection alive.
  }
}

run().catch(console.dir);

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
