import { NextRequest, NextResponse } from 'next/server'

// In-memory store for trusted contacts (use database in production)
const contacts = new Map<string, any>()

export async function GET() {
  return NextResponse.json({ contacts: Array.from(contacts.values()) })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const contact = {
      id: Date.now().toString(),
      ...body,
      createdAt: new Date().toISOString(),
      consentGiven: true,
      isActive: true,
    }
    contacts.set(contact.id, contact)
    return NextResponse.json(contact, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create contact' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  
  if (!id || !contacts.delete(id)) {
    return NextResponse.json(
      { error: 'Contact not found' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({ success: true })
}
