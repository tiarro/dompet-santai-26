const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { PGlite } = require('@electric-sql/pglite')

async function test() {
  const db = new PGlite()
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users (id uuid primary key);`)
    await db.exec(readFileSync('supabase/migrations/20261218080656_assistant_telegram_accounts.sql', 'utf8'))
    const table = 'public.assistant_telegram_accounts'
    const first = '11111111-1111-4111-8111-111111111111'
    const second = '22222222-2222-4222-8222-222222222222'
    await db.query('insert into auth.users values ($1), ($2)', [first, second])
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`set role ${role}`)
      await assert.rejects(db.query(`select * from ${table}`), error => error.code === '42501')
      await assert.rejects(db.query(`insert into ${table}(user_id) values ($1)`, [first]), error => error.code === '42501')
    }
    await db.exec('set role service_role')
    const hash = 'a'.repeat(64)
    await db.query(`insert into ${table}(user_id, challenge_hash, expires_at) values ($1, $2, now() + interval '5 minutes')`, [first, hash])
    const claim = id => db.query(`update ${table} set challenge_hash = null, pending_telegram_user_id = $1
      where challenge_hash = $2 and expires_at > now() and telegram_user_id is null returning user_id`, [id, hash])
    assert.equal((await claim('123')).rows[0].user_id, first)
    assert.equal((await claim('456')).rows.length, 0)
    assert.equal((await db.query(`select * from ${table} where telegram_user_id = '123'`)).rows.length, 0)

    const approve = owner => db.query(`update ${table} set telegram_user_id = '123', pending_telegram_user_id = null, expires_at = null
      where user_id = $1 and pending_telegram_user_id = '123' and expires_at > now() returning user_id`, [owner])
    assert.equal((await approve(second)).rows.length, 0)
    assert.equal((await approve(first)).rows[0].user_id, first)
    await assert.rejects(db.query(`insert into ${table}(user_id, telegram_user_id) values ($1, '123')`, [second]), error => error.code === '23505')
    await db.query(`delete from ${table} where user_id = $1`, [first])
    assert.equal((await db.query(`select * from ${table} where telegram_user_id = '123'`)).rows.length, 0)
    console.log('PASS: akses tabel privat, kode hanya sekali, konfirmasi per pemilik, ikatan unik, pencabutan.')
  } finally { await db.close() }
}

test().catch(error => { console.error(error); process.exitCode = 1 })
