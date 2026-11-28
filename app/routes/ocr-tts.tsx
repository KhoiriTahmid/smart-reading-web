import { OcrTtsPanel } from "~/features/ocr-tts/components/ocr-tts-panel";

export function meta() {
  return [{ title: "Upload Document · Smart Reading" }];
}

export default function OcrTtsRoute() {
  return <OcrTtsPanel />;
}
