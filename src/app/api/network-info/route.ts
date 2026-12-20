import { NextResponse } from "next/server";
import os from "os";

export async function GET() {
  const nets = os.networkInterfaces();
  const addresses: string[] = [];

  for (const name of Object.keys(nets)) {
    const entries = nets[name] ?? [];
    for (const net of entries) {
      if (net.family === "IPv4" && !net.internal) {
        addresses.push(net.address);
      }
    }
  }

  const port = process.env.PORT || "3000";
  const joinUrls = addresses.map((ip) => `http://${ip}:${port}`);

  return NextResponse.json({
    addresses,
    port,
    primaryUrl: joinUrls[0] ?? `http://localhost:${port}`,
    joinUrls: joinUrls.length > 0 ? joinUrls : [`http://localhost:${port}`],
  });
}
