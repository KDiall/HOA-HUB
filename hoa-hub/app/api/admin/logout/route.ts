export async function POST() {
  const cookie = "admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"

  return Response.json(
    { success: true },
    {
      status: 200,
      headers: { "Set-Cookie": cookie },
    },
  )
}
