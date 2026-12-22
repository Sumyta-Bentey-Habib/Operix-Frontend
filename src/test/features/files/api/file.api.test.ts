import { afterEach, describe, expect, it, vi } from "vitest";
import { fileApi } from "@/features/files/api/file.api";

describe("fileApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("downloads files through the file id endpoint", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(new Blob(["content"]), {
        status: 200,
        headers: {
          "Content-Disposition": 'attachment; filename="report.pdf"',
        },
      }),
    );

    const result = await fileApi.download("file-1");

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5000/api/v1/files/file-1/download",
    );
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain("/api/v1/api/v1");
    expect(result.filename).toBe("report.pdf");
  });

  it("reports safe storage capabilities from the capabilities endpoint", async () => {
    const capabilities = {
      enabled: false,
      maxFiles: 5,
      maxFileSizeBytes: 10_485_760,
      allowedMimeTypes: ["application/pdf"],
    };
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(capabilities), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await fileApi.getCapabilities();

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5000/api/v1/files/capabilities",
    );
    expect(result).toEqual(capabilities);
  });
});
