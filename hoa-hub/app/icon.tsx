import { ImageResponse } from "next/og"

export const size = { width: 32, height: 32 }
export const contentType = "image/svg+xml"

export default function Icon() {
  return new ImageResponse(
    (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="32"
        height="32"
        viewBox="0 0 32 32"
      >
        <rect width="32" height="32" rx="6" fill="#B8576B" />
        <rect x="2" y="2" width="28" height="28" rx="5" fill="#FAF7F2" />
        <text
          x="16"
          y="22"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="18"
          fontWeight="600"
          fill="#B8576B"
          textAnchor="middle"
        >
          H
        </text>
      </svg>
    ),
    { ...size }
  )
}
