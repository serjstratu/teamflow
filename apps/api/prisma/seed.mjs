import { PasswordHasher } from '@nestjs/authentication'
import dotenv from 'dotenv'
import pg from 'pg'

dotenv.config({ path: '.env' })

const { Pool } = pg
const passwordHasher = new PasswordHasher()
const demoPassword = '123456'

const demoUsers = [
  {
    username: 'serj',
    email: 'serj@teamflow.local',
    firstName: 'Serj',
    lastName: 'Admin',
    role: 'ADMIN',
  },
  {
    username: 'test-user',
    email: 'test@teamflow.local',
    firstName: 'Test',
    lastName: 'User',
    role: 'USER',
  },
  { username: 'alex', email: 'alex@teamflow.local', firstName: 'Alex', lastName: 'Morgan' },
  { username: 'maria', email: 'maria@teamflow.local', firstName: 'Maria', lastName: 'Popescu' },
  { username: 'daniel', email: 'daniel@teamflow.local', firstName: 'Daniel', lastName: 'Rusu' },
  { username: 'elena', email: 'elena@teamflow.local', firstName: 'Elena', lastName: 'Ionescu' },
  { username: 'mihai', email: 'mihai@teamflow.local', firstName: 'Mihai', lastName: 'Ceban' },
  { username: 'ana', email: 'ana@teamflow.local', firstName: 'Ana', lastName: 'Popa' },
  { username: 'victor', email: 'victor@teamflow.local', firstName: 'Victor', lastName: 'Munteanu' },
  { username: 'irina', email: 'irina@teamflow.local', firstName: 'Irina', lastName: 'Dumitru' },
  { username: 'andrei', email: 'andrei@teamflow.local', firstName: 'Andrei', lastName: 'Lupu' },
  { username: 'sofia', email: 'sofia@teamflow.local', firstName: 'Sofia', lastName: 'Marin' },
]

function assertLocalDatabase(connectionString) {
  if (!connectionString) {
    throw new Error('DATABASE_URL is missing. Demo seeding requires a local database.')
  }

  const databaseUrl = new URL(connectionString)
  if (!['localhost', '127.0.0.1', '::1'].includes(databaseUrl.hostname)) {
    throw new Error('Refusing to seed demo users into a non-local database.')
  }
}

async function main() {
  assertLocalDatabase(process.env.DATABASE_URL)

  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    for (const user of demoUsers) {
      const passwordHash = await passwordHasher.hash(demoPassword)
      await pool.query(
        `INSERT INTO "User" ("id", "username", "email", "passwordHash", "firstName", "lastName", "role", "createdAt", "updatedAt")
         VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6::"UserRole", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT ("username") DO UPDATE SET
           "email" = EXCLUDED."email",
           "passwordHash" = EXCLUDED."passwordHash",
           "firstName" = EXCLUDED."firstName",
           "lastName" = EXCLUDED."lastName",
           "role" = EXCLUDED."role",
           "updatedAt" = CURRENT_TIMESTAMP`,
        [
          user.username,
          user.email,
          passwordHash,
          user.firstName,
          user.lastName,
          user.role ?? 'USER',
        ],
      )
    }
  } finally {
    await pool.end()
  }

  console.log(`Seeded ${demoUsers.length} local demo users.`)
  console.log('Demo credentials: username serj, password 123456 (local development only).')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
