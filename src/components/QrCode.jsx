import { useMemo } from "react";
import { qrPayload, qrSvgData } from "../utils/qr";

export function QrCode({ passNo }) {
  const { viewBox, path } = useMemo(() => qrSvgData(qrPayload(passNo || "CP-00-000")), [passNo]);

  return (
    <div className="mini-qr" aria-label="QR code">
      <svg viewBox={viewBox} role="img" aria-label="QR code for this pass" shapeRendering="crispEdges">
        <rect width="100%" height="100%" fill="#fff" />
        <path d={path} fill="#000" />
      </svg>
    </div>
  );
}
