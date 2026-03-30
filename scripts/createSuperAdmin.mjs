/**
 * Cria o usuário SuperAdmin no Firebase Authentication + Firestore
 *
 * Uso:
 *   node scripts/createSuperAdmin.mjs
 *
 * Preencha EMAIL e PASSWORD abaixo antes de rodar.
 */

import { initializeApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

// ── Configurar aqui ──────────────────────────────────────────────────────────
const EMAIL    = 'admin@clienteplus.com.br'   // ← mude para o seu e-mail
const PASSWORD = 'Senha@2026'                  // ← mude para uma senha forte
// ────────────────────────────────────────────────────────────────────────────

// Lê o .env manualmente (sem dotenv)
const __dirname = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(__dirname, '../.env')
const envVars = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => {
      const [key, ...rest] = l.split('=')
      return [key.trim(), rest.join('=').trim().replace(/^"|"$/g, '')]
    })
)

const firebaseConfig = {
  apiKey:            envVars.VITE_FIREBASE_API_KEY,
  authDomain:        envVars.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         envVars.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     envVars.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: envVars.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             envVars.VITE_FIREBASE_APP_ID,
}

const app  = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db   = getFirestore(app)

async function main() {
  console.log('Criando SuperAdmin...')
  const { user } = await createUserWithEmailAndPassword(auth, EMAIL, PASSWORD)
  console.log('✓ Usuário criado no Auth:', user.uid)

  await setDoc(doc(db, 'users', user.uid), {
    email:     EMAIL,
    role:      'superadmin',
    createdAt: serverTimestamp(),
  })
  console.log('✓ Perfil salvo no Firestore')
  console.log('\nSuperAdmin criado com sucesso!')
  console.log('  E-mail:', EMAIL)
  console.log('  UID:   ', user.uid)
  process.exit(0)
}

main().catch((err) => {
  console.error('Erro:', err.message)
  process.exit(1)
})
