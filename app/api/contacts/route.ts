import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const createContactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  relationship: z
    .string()
    .trim()
    .min(1, 'Relationship is required')
    .max(80, 'Relationship is too long'),
  phone: z
    .string()
    .trim()
    .min(3, 'Phone number is too short')
    .max(24, 'Phone number is too long')
    .regex(/^[+\d\s\-()]+$/, 'Phone number contains invalid characters'),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  consentGiven: z.boolean().optional().default(true),
})

interface StoredContact {
  id: string
  name: string
  relationship: string
  phone: string
  email?: string
  consentGiven: boolean
  consentTimestamp: string
  createdAt: string
  isActive: boolean
}

// In-memory store for trusted contacts (use encrypted database in production)
const contacts = new Map<string, StoredContact>()

export async function GET() {
  return NextResponse.json({ contacts: Array.from(contacts.values()) })
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json()
    const parsed = createContactSchema.safeParse(rawBody)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      )
    }

    const now = new Date().toISOString()
    const contact: StoredContact = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: parsed.data.name,
      relationship: parsed.data.relationship,
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      consentGiven: parsed.data.consentGiven,
      consentTimestamp: now,
      createdAt: now,
      isActive: true,
    }

    contacts.set(contact.id, contact)
    return NextResponse.json(contact, { status: 201 })
  } catch (error) {
    console.error('Contacts POST error:', error)
    return NextResponse.json(
      { error: 'Invalid JSON payload or failed to create contact' },
      { status: 400 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const url = new URL(request.url)
  const id = url.searchParams.get('id')?.trim()

  if (!id || !contacts.delete(id)) {
    return NextResponse.json(
      { error: 'Contact not found' },
      { status: 404 }
    )
  }

  return NextResponse.json({ success: true })
}
