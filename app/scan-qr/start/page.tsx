'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import jsQR from 'jsqr';
import { QrCode } from 'lucide-react';
import { primaryButton, TextField } from '@/components/Dashboard/Shared/FormField';
import { parsePassportCode, passportPath } from '@/lib/passport-link';

export default function ScanQRStartPage() {
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleScan = useCallback(
    (data: string) => {
      setScanning(false);
      const passportCode = parsePassportCode(data);
      if (passportCode) router.push(passportPath(passportCode));
      else setMessage('This is not an AhaarSetu passport QR code.');
    },
    [router],
  );

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | undefined;
    let frame = 0;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    const readFrame = () => {
      const video = videoRef.current;
      if (stopped || !video || !context) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);
        const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
        if (result?.data) {
          handleScan(result.data);
          return;
        }
      }
      frame = requestAnimationFrame(readFrame);
    };

    const start = async () => {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        stream = camera;
        if (stopped || !videoRef.current) {
          camera.getTracks().forEach((track) => track.stop());
          return;
        }
        videoRef.current.srcObject = camera;
        await videoRef.current.play();
        readFrame();
      } catch {
        if (stopped) return;
        setScanning(false);
        setMessage('The camera is not available. Allow camera access in your browser, or type the code below.');
      }
    };
    start();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [scanning, handleScan]);

  const openCode = (event: React.FormEvent) => {
    event.preventDefault();
    const passportCode = parsePassportCode(code);
    if (passportCode) router.push(passportPath(passportCode));
    else setCodeError('Enter the 12-character code printed under the QR code.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-700 via-green-500 to-green-300 flex flex-col items-center justify-center px-4 pt-[16vh] pb-16">
      <motion.h1
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-4xl sm:text-5xl font-extrabold text-white mb-10 drop-shadow-lg text-center"
      >
        QR Code Scanner
      </motion.h1>
      <div className="bg-green-100 rounded-3xl shadow-2xl p-8 sm:p-12 text-center max-w-lg w-full">
        {scanning ? (
          <>
            <video ref={videoRef} playsInline muted className="w-full border-4 border-green-400 rounded-lg" />
            <p className="my-4 text-lg text-green-900">Point your camera at the QR code.</p>
            <button type="button" onClick={() => setScanning(false)} className={primaryButton}>
              Stop Scanning
            </button>
          </>
        ) : (
          <>
            <QrCode className="mx-auto mb-6 text-green-600 w-24 h-24 sm:w-32 sm:h-32" />
            {message && (
              <p role="alert" className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-yellow-800">
                {message}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setMessage('');
                setScanning(true);
              }}
              className="w-full text-xl font-bold py-4 px-6 rounded-full bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg hover:from-green-700 hover:to-emerald-700 transition duration-300"
            >
              {message ? 'Try Again' : 'Start Camera'}
            </button>
          </>
        )}
        <form onSubmit={openCode} className="mt-8 pt-8 border-t border-green-300 space-y-4">
          <TextField
            label="Or type the passport code"
            value={code}
            autoComplete="off"
            autoCapitalize="characters"
            onChange={(e) => {
              setCode(e.target.value);
              setCodeError('');
            }}
            error={codeError}
          />
          <button type="submit" className={`${primaryButton} w-full`}>
            Open Passport
          </button>
        </form>
      </div>
    </div>
  );
}
