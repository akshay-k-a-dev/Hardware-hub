import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const categories = [
  { name: 'Microcontrollers', description: 'Arduino, ESP32, STM32, NodeMCU and more', icon: '🔬' },
  { name: 'Single Board Computers', description: 'Raspberry Pi, Orange Pi, BeagleBone', icon: '💻' },
  { name: 'Sensors', description: 'Temperature, humidity, motion, ultrasonic, IR, RFID, GPS', icon: '📡' },
  { name: 'Communication Modules', description: 'GSM, Bluetooth, Wi-Fi, ZigBee, LoRa, NRF24', icon: '📶' },
  { name: 'Motors & Actuators', description: 'Servo, stepper, DC motors, relays, solenoids', icon: '⚙️' },
  { name: 'Development Tools', description: 'Breadboards, multimeters, oscilloscopes, logic analyzers', icon: '🔧' },
  { name: 'Components', description: 'IC kits, capacitor kits, resistor kits, jumper wires', icon: '🧩' },
  { name: 'Robotics', description: 'Robot chassis, wheels, robot kits', icon: '🤖' },
  { name: 'Displays', description: 'LCD, OLED, TFT, seven segment displays', icon: '📺' },
]

// Parse CLI args: --email x --password y --name "z"
function parseArgs() {
  const args = process.argv.slice(2)
  const result: Record<string, string> = {}
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--') && args[i + 1]) {
      result[args[i].slice(2)] = args[++i]
    }
  }
  return result
}

async function seedCategories() {
  console.log('🌱 Seeding categories...')
  for (const cat of categories) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    })
  }
  console.log(`   ✅ ${categories.length} categories ready`)
}

async function seedSuperAdmin(email: string, password: string, name: string) {
  console.log(`🔐 Seeding superadmin (${email})...`)

  const passwordHash = await bcrypt.hash(password, 12)
  const existing = await prisma.user.findUnique({ where: { email } })

  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { role: 'SUPER_ADMIN', passwordHash },
    })
    console.log('   ✅ Existing user updated to SUPER_ADMIN with new password')
    return
  }

  await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      role: 'SUPER_ADMIN',
      isVerified: true,
      trustScore: { create: { score: 100 } },
    },
  })
  console.log('   ✅ Superadmin created successfully')
}

async function main() {
  const args = parseArgs()

  await seedCategories()

  if (args.email && args.password) {
    await seedSuperAdmin(args.email, args.password, args.name ?? 'Super Admin')
  } else {
    console.log('ℹ️  No --email / --password provided — skipping superadmin seed')
    console.log('   Usage: npx tsx prisma/seed.ts --email x@y.com --password secret --name "Name"')
  }
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
