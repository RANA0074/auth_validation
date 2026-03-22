require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

let dbConnected = false;

pool.connect()
    .then(() => console.log("✅ DB Connected"))
    .catch(err => console.error("❌ DB Error:", err));

const USERS_FILE = path.join(__dirname, 'users.json');

async function init() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('PostgreSQL connected and table ready.');
        dbConnected = true;
    } catch (err) {
        console.warn('PostgreSQL initialization failed. Gracefully falling back to JSON file storage mode.');
        dbConnected = false;
    }

    try {
        await fs.access(USERS_FILE);
    } catch (error) {
        await fs.writeFile(USERS_FILE, JSON.stringify([]));
    }
}

init();

async function readUsersFromJson() {
    try {
        const data = await fs.readFile(USERS_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (err) {
        return [];
    }
}

async function saveUserToJson(user) {
    try {
        const users = await readUsersFromJson();
        users.push(user);
        await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
    } catch (err) {
        console.error(err);
    }
}

app.post('/api/auth/signup', async (req, res) => {
    const { name, email, password } = req.body;

    try {
        let userExists = false;
        const usersInJson = await readUsersFromJson();

        if (dbConnected) {
            try {
                const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
                userExists = result.rows.length > 0;
            } catch (err) {
                dbConnected = false;
            }
        }

        if (!userExists) {
            userExists = usersInJson.some(u => u.email === email);
        }

        if (userExists) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        let userRecord = {
            id: Date.now(),
            name,
            email,
            password: hashedPassword,
            created_at: new Date()
        };

        if (dbConnected) {
            try {
                const newUser = await pool.query(
                    'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
                    [name, email, hashedPassword]
                );
                userRecord = newUser.rows[0];
            } catch (err) {
                console.warn('Failed to insert to Postgres, saving to JSON only.');
                dbConnected = false;
            }
        }

        await saveUserToJson(userRecord);

        const { password: _, ...safeUser } = userRecord;

        res.status(201).json({ message: 'Signup successful', user: safeUser });
    } catch (err) {
        res.status(500).json({ message: 'Server Error during signup' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        let user = null;

        if (dbConnected) {
            try {
                const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
                if (userResult.rows.length > 0) {
                    user = userResult.rows[0];
                }
            } catch (err) {
                dbConnected = false;
            }
        }

        if (!user) {
            const usersInJson = await readUsersFromJson();
            user = usersInJson.find(u => u.email === email);
        }

        if (!user) {
            return res.status(400).json({ message: 'Invalid Credentials' });
        }


        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid Credentials' });
        }

        const payload = {
            user: {
                id: user.id
            }
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET || 'secretcode123',
            { expiresIn: '1h' }
        );

        res.json({ token, message: 'Login successful' });

    } catch (err) {
        res.status(500).json({ message: 'Server Error during login' });
    }
});