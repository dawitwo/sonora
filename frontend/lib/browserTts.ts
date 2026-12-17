export type Progress = (message: string) => void;

/** In-browser voices are not part of this build. Speech comes from the server (see lib/api.ts). */
export async function synthesizeInBrowser(
  _text: string,
  _voice: string,
  _speed: number,
  _onProgress?: Progress,
): Promise<Blob> {
  throw new Error("In-browser voices are not enabled on this site.");
}
