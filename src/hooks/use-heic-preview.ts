"use client";

import {
  decodeHeicLayers,
  type DecodeHeicProgress,
  type HeicLayerPreview,
} from "@/lib/decode-heic-layers";
import {
  clearHeicPreviewDevSnapshot,
  readHeicPreviewDevSnapshot,
  writeHeicPreviewDevSnapshot,
} from "@/lib/heic-preview-dev-cache";
import type { Metadata } from "@/lib/metadata";
import {
  heicFileRejectedMessage,
  isAcceptedHeicFile,
} from "@/lib/heic-file-picker";
import {
  heicFileTooLarge,
  heicFileTooLargeMessage,
} from "@/lib/heic-upload-limits";
import {
  revokeAllPreviewUrls,
  revokePreviewUrl,
} from "@/lib/preview-url-registry";

function upsertLayerPreview(
  prev: HeicLayerPreview[],
  layer: HeicLayerPreview,
): HeicLayerPreview[] {
  const existing = prev.find((entry) => entry.index === layer.index);
  if (existing?.previewUrl) {
    revokePreviewUrl(existing.previewUrl);
  }
  const exists = prev.some((entry) => entry.index === layer.index);
  if (exists) {
    return prev.map((entry) => (entry.index === layer.index ? layer : entry));
  }
  return [...prev, layer].sort((a, b) => a.index - b.index);
}

function resetPreviewState(
  fileName: string,
  setters: {
    setLayers: (layers: HeicLayerPreview[]) => void;
    setProgress: (progress: DecodeHeicProgress | null) => void;
    setSourceSummary: (summary: Metadata | null) => void;
    setOutputSummary: (summary: Metadata | null) => void;
    setFileName: (name: string) => void;
    setError: (error: string | null) => void;
    setLoading: (loading: boolean) => void;
  },
  error: string | null,
) {
  revokeAllPreviewUrls();
  setters.setLayers([]);
  setters.setProgress(null);
  setters.setSourceSummary(null);
  setters.setOutputSummary(null);
  setters.setFileName(fileName);
  setters.setError(error);
  setters.setLoading(false);
  clearHeicPreviewDevSnapshot();
}
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";

function initialFromDevCache() {
  const cached = readHeicPreviewDevSnapshot();
  return {
    fileName: cached?.fileName ?? null,
    layers: cached?.layers ?? [],
    sourceSummary: cached?.sourceSummary ?? null,
    outputSummary: cached?.outputSummary ?? null,
    error: cached?.error ?? null,
  };
}

export function useHeicPreview() {
  const [initial] = useState(initialFromDevCache);
  const inputRef = useRef<HTMLInputElement>(null);
  const clearProgressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const [fileName, setFileName] = useState(initial.fileName);
  const [layers, setLayers] = useState<HeicLayerPreview[]>(initial.layers);
  const [error, setError] = useState<string | null>(initial.error);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<DecodeHeicProgress | null>(null);
  const [sourceSummary, setSourceSummary] = useState<Metadata | null>(
    initial.sourceSummary,
  );
  const [outputSummary, setOutputSummary] = useState<Metadata | null>(
    initial.outputSummary,
  );

  useEffect(() => {
    writeHeicPreviewDevSnapshot({
      fileName,
      layers,
      sourceSummary,
      outputSummary,
      error,
    });
  }, [fileName, layers, sourceSummary, outputSummary, error]);

  useEffect(() => {
    return () => {
      if (clearProgressTimeoutRef.current) {
        clearTimeout(clearProgressTimeoutRef.current);
      }
      revokeAllPreviewUrls();
    };
  }, []);

  const handleFile = useCallback(async (file: File) => {
    if (heicFileTooLarge(file)) {
      resetPreviewState(
        file.name,
        {
          setLayers,
          setProgress,
          setSourceSummary,
          setOutputSummary,
          setFileName,
          setError,
          setLoading,
        },
        heicFileTooLargeMessage(file),
      );
      return;
    }

    revokeAllPreviewUrls();
    setLoading(true);
    setError(null);
    setLayers([]);
    setProgress(null);
    setSourceSummary(null);
    setOutputSummary(null);
    setFileName(file.name);
    clearHeicPreviewDevSnapshot();

    if (clearProgressTimeoutRef.current) {
      clearTimeout(clearProgressTimeoutRef.current);
      clearProgressTimeoutRef.current = null;
    }

    try {
      const buffer = await file.arrayBuffer();
      const result = await decodeHeicLayers(buffer, {
        inputFileName: file.name,
        onProgress: (next) => {
          setProgress(next);
          if (next.sourceSummary) {
            setSourceSummary(next.sourceSummary);
          }
          if (next.outputSummary) {
            setOutputSummary(next.outputSummary);
          }
          if (next.layer) {
            const layer = next.layer;
            setLayers((prev) => upsertLayerPreview(prev, layer));
          }
        },
      });
      setSourceSummary(result.sourceSummary);
      setOutputSummary(result.outputSummary);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to decode HEIC file";
      setError(message);
      setProgress(null);
    } finally {
      setLoading(false);
      clearProgressTimeoutRef.current = setTimeout(() => {
        setProgress(null);
        clearProgressTimeoutRef.current = null;
      }, 600);
    }
  }, []);

  const rejectFile = useCallback((file: File) => {
    resetPreviewState(
      file.name,
      {
        setLayers,
        setProgress,
        setSourceSummary,
        setOutputSummary,
        setFileName,
        setError,
        setLoading,
      },
      heicFileRejectedMessage(file),
    );
  }, []);

  const processSelectedFile = useCallback(
    async (file: File, input?: HTMLInputElement | null) => {
      setChecking(true);
      setError(null);
      try {
        const accepted = await isAcceptedHeicFile(file);
        if (!accepted) {
          rejectFile(file);
          return;
        }
        await handleFile(file);
      } finally {
        setChecking(false);
        if (input) {
          input.value = "";
        }
      }
    },
    [handleFile, rejectFile],
  );

  const onInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }
      void processSelectedFile(file, event.target);
    },
    [processSelectedFile],
  );

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLLabelElement>) => {
      event.preventDefault();
      const file = event.dataTransfer.files?.[0];
      if (!file) {
        return;
      }
      void processSelectedFile(file);
    },
    [processSelectedFile],
  );

  return {
    inputRef,
    fileName,
    layers,
    error,
    checking,
    loading,
    progress,
    sourceSummary,
    outputSummary,
    onInputChange,
    onDrop,
  };
}
