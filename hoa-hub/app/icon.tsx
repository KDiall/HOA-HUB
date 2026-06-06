import { ImageResponse } from "next/og"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#B8576B",
          borderRadius: 6,
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#FAF7F2",
            borderRadius: 5,
            fontSize: 20,
            fontWeight: 700,
            color: "#B8576B",
          }}
        >
          H
        </div>
      </div>
    ),
    { ...size }
  )
}
