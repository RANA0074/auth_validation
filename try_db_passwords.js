const { Client } = require('pg');

const passwordsToTry = [
    'postgres',
    'password',
    'admin',
    'root',
    '',
    '1234',
    '12345',
    '123456',
    '12345678',
    'qwerty',
    'docker'
];

async function tryPasswords() {
    console.log("Attempting to find the correct PostgreSQL password...");
    for (const pwd of passwordsToTry) {
        const client = new Client({
            user: 'postgres',
            host: 'localhost',
            database: 'postgres',
            password: pwd,
            port: 5432,
        });

        try {
            await client.connect();
            console.log(`\nSUCCESS!! The correct password is: "${pwd}"`);
            await client.end();
            return pwd;
        } catch (err) {
            process.stdout.write('.');
        }
    }
    console.log("\nFAILED: Could not guess the password.");
    return null;
}

tryPasswords();
