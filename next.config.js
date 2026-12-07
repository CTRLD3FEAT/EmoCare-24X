/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/:all',
        headers: [
          // Prevent MIME-type sniffing
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Referrer policy: only send origin when navigating same-origin
          { key: 'Referrer-Policy', value: 'no-referrer-when-downgrade' },
          // Disallow embedding in frames (clickjacking protection)
          { key: 'X-Frame-Options', value: 'DENY' },
          // Restrict dangerous APIs to same origin only
          // - microphone: allowed only when user explicitly grants via self context
          // - camera: disabled entirely
          // - geolocation: disabled entirely
          // - payment: disabled
          // - usb: disabled
          {
            key: 'Permissions-Policy',
            value: 'microphone=(self); camera=(); geolocation=(); payment=(); usb=()',
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
