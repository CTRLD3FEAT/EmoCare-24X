/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/(.*)',
        headers: [
          // Prevent MIME-type sniffing
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Referrer policy: only send origin when navigating same-origin
          { key: 'Referrer-Policy', value: 'no-referrer-when-downgrade' },
          // Disallow embedding in frames (clickjacking protection)
          { key: 'X-Frame-Options', value: 'DENY' },
          // Restrict sensitive APIs to same origin only (comma-separated per Permissions-Policy spec)
          {
            key: 'Permissions-Policy',
            value: 'microphone=(self), camera=(), geolocation=(), payment=(), usb=()',
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
