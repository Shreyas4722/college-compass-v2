import test from 'node:test'
import assert from 'node:assert/strict'
import { hostOf, uriProblem } from '../src/lib/connect.js'

test('the logged host never includes the login', () => {
  assert.equal(hostOf('mongodb+srv://me:p@ss@c1.abc.mongodb.net/db?x=1'), 'c1.abc.mongodb.net')
  assert.equal(hostOf('mongodb://localhost:27017/db'), 'localhost:27017')
})

test('common MONGODB_URI mistakes are named', () => {
  const hosted = { hosted: true }
  assert.match(uriProblem('', hosted), /not set/)
  assert.match(uriProblem('"mongodb+srv://a:b@c/d"', hosted), /start with/)
  assert.match(uriProblem('mongodb+srv://a:<db_password>@c/d', hosted), /placeholder/)
  assert.match(uriProblem('mongodb://localhost:27017/d', hosted), /localhost/)
  assert.equal(uriProblem('mongodb+srv://a:b@c.mongodb.net/d', hosted), null)
  assert.equal(uriProblem(''), null)
  assert.equal(uriProblem('mongodb://localhost:27017/d'), null)
})
