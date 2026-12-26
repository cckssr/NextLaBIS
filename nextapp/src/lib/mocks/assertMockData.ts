import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/**
 * Call before mock data is returned or changed. With openBIS configured, made-up
 * entities next to real ones could be taken for real.
 */
export function assertMockData(): void {
  if (getOpenbisServer())
    throw new Error("This data is not connected to openBIS yet");
}
