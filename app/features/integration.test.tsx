import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the backend services to simulate an authenticated end-to-end user session
vi.mock("~/services/auth.service", () => ({
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("~/services/ocr-tts.service", () => ({
  createOcrTtsJob: vi.fn(),
  getOcrTtsJob: vi.fn(),
  retryOcrTtsJob: vi.fn(),
}));

vi.mock("~/services/history.service", () => ({
  getHistory: vi.fn(),
  getHistoryDetail: vi.fn(),
  retryHistory: vi.fn(),
  deleteHistory: vi.fn(),
}));

vi.mock("~/hooks/use-device-context", () => ({
  useDevice: () => ({ send: vi.fn() }),
}));

import { getCurrentUser } from "~/services/auth.service";
import { createOcrTtsJob, getOcrTtsJob } from "~/services/ocr-tts.service";
import { getHistory, getHistoryDetail } from "~/services/history.service";
import { OcrTtsPanel } from "~/features/ocr-tts/components/ocr-tts-panel";
import { HistoryTable } from "~/features/history/components/history-table";
import { DeviceControls } from "~/features/dashboard/components/device-controls";
import { Sidebar } from "~/components/layout/sidebar";
import { useOcrTtsStore } from "~/stores/ocr-tts.store";
import { useDeviceStore } from "~/stores/device.store";
import type { AuthUser } from "~/types/auth";
import type { ReadingHistory } from "~/types/domain";

describe("Frontend Integration - Reading Workflows", () => {
  const adminUser: AuthUser = {
    userId: "admin-1",
    name: "Admin User",
    email: "admin@gmail.com",
    role: {
      roleId: "r-admin",
      name: "Super Admin",
      permissions: { FULL_ACCESS: true },
    },
  };

  const standardUser: AuthUser = {
    userId: "user-1",
    name: "Standard User",
    email: "user@gmail.com",
    role: {
      roleId: "r-user",
      name: "User",
      permissions: {
        DASHBOARD: true,
        "OCR.CREATE": true,
        "TTS.CREATE": true,
        "READING_HISTORY.LIST": true,
        "USER.LIST": false,
        "ROLE.LIST": false,
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useOcrTtsStore.getState().reset();
  });

  it("Integration 1: Sidebar respects RBAC - standard user cannot see Users & Roles links", () => {
    const { unmount } = render(
      <MemoryRouter>
        <Sidebar user={standardUser} />
      </MemoryRouter>,
    );

    const userLinks = screen.getAllByRole("link").map((a) => a.getAttribute("title"));
    expect(userLinks).toContain("Dashboard");
    expect(userLinks).toContain("Upload Document");
    expect(userLinks).toContain("History Read");
    expect(userLinks).not.toContain("Users");
    expect(userLinks).not.toContain("Roles");

    unmount();

    // Admin should see all
    render(
      <MemoryRouter>
        <Sidebar user={adminUser} />
      </MemoryRouter>,
    );

    const adminLinks = screen.getAllByRole("link").map((a) => a.getAttribute("title"));
    expect(adminLinks).toContain("Users");
    expect(adminLinks).toContain("Roles");
  });

  it("Integration 2: OCR-to-Speech Job Submission and Result Rendering", async () => {
    vi.mocked(createOcrTtsJob).mockResolvedValue({
      historyId: "hist-e2e-1",
      name: "sample.png",
      status: "COMPLETED",
      extractedText: "Halo ini teks hasil OCR terintegrasi.",
      audioUrl: "https://s3.mock/audio.mp3",
      imageUrl: "https://s3.mock/sample.png",
      voice: "female",
      remark: null,
      errorMessage: null,
      createdAt: new Date().toISOString(),
    });

    render(
      <MemoryRouter>
        <OcrTtsPanel />
      </MemoryRouter>,
    );

    // Pick file
    const fakeFile = new File([new Uint8Array(100)], "sample.png", { type: "image/png" });
    useOcrTtsStore.getState().pick(fakeFile);

    // Click Convert button
    const convertBtn = screen.getByRole("button", { name: /convert to speech/i });
    await userEvent.click(convertBtn);

    // Expect status to reach done and extracted text to be shown
    await waitFor(() => {
      expect(screen.getByText("Halo ini teks hasil OCR terintegrasi.")).toBeInTheDocument();
    });
    expect(createOcrTtsJob).toHaveBeenCalledWith(fakeFile, "female", "sample.png", "id", "PRIVATE");
  });

  it("Integration 3: Reading History Table opens Detail Modal with full metadata and playable audio", async () => {
    const mockDetail: ReadingHistory = {
      id: "hist-detail-1",
      title: "Dokumen Sejarah",
      reader: "Khoiri",
      extractedText: "Teks lengkap dokumen sejarah Indonesia.",
      audioUrl: "https://s3.mock/audio-detail.mp3",
      imageUrl: "https://s3.mock/img-detail.png",
      voice: "male",
      lang: "id",
      readAt: "2026-11-04T12:00:00Z",
      status: "done",
    };
    vi.mocked(getHistoryDetail).mockResolvedValue(mockDetail);

    const mockItems: ReadingHistory[] = [mockDetail];

    render(
      <MemoryRouter>
        <HistoryTable items={mockItems} />
      </MemoryRouter>,
    );

    // Verify row displays
    expect(screen.getByText("Dokumen Sejarah")).toBeInTheDocument();

    // Click the "Detail" button
    const detailBtn = screen.getByRole("button", { name: /detail/i });
    await userEvent.click(detailBtn);

    // Verify modal popped up with full text in modal and reader (found in table and in modal)
    await waitFor(() => {
      expect(screen.getAllByText("Teks lengkap dokumen sejarah Indonesia.")).toHaveLength(2);
      expect(screen.getAllByText("Khoiri")).toHaveLength(2);
    });
  });

  it("Integration 4: Multi-page PDF upload renders page switcher and navigates between pages", async () => {
    vi.mocked(createOcrTtsJob).mockResolvedValue({
      historyId: "hist-pdf-1",
      name: "guide.pdf",
      extractedText: "Bab 1: Pengenalan Smart Reading\n\nBab 2: Panduan Penggunaan",
      pageCount: 2,
      pages: [
        { pageNumber: 1, text: "Bab 1: Pengenalan Smart Reading", audioUrl: "https://s3.mock/p1.mp3" },
        { pageNumber: 2, text: "Bab 2: Panduan Penggunaan", audioUrl: "https://s3.mock/p2.mp3" },
      ],
      audioUrl: "https://s3.mock/p1.mp3",
      imageUrl: null,
      voice: "female",
      status: "COMPLETED",
      remark: null,
      createdAt: "2026-11-09T00:00:00Z",
    });

    render(
      <MemoryRouter>
        <OcrTtsPanel />
      </MemoryRouter>,
    );

    const pdfFile = new File([new Uint8Array(100)], "guide.pdf", { type: "application/pdf" });
    useOcrTtsStore.getState().pick(pdfFile);

    const convertBtn = screen.getByRole("button", { name: /convert to speech/i });
    await userEvent.click(convertBtn);

    // Verify Page 1 text and switcher are visible
    await waitFor(() => {
      expect(screen.getByText("Bab 1: Pengenalan Smart Reading")).toBeInTheDocument();
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });

    // Click Next Page button
    const nextBtn = screen.getByTitle(/next page/i);
    await userEvent.click(nextBtn);

    // Verify Page 2 text is now active
    await waitFor(() => {
      expect(screen.getByText("Bab 2: Panduan Penggunaan")).toBeInTheDocument();
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    });
  });

  it("Integration 5: DeviceControls only provides Next page flip button (no Previous flip button)", async () => {
    const sendMock = vi.fn();
    render(
      <MemoryRouter>
        <DeviceControls
          send={sendMock}
          status="open"
          mode="standby"
          page={2}
          volume={80}
          speed={1}
        />
      </MemoryRouter>,
    );

    // Next button exists and sends { type: "flip", step: 1 }
    const nextBtn = screen.getByRole("button", { name: /^next$/i });
    expect(nextBtn).toBeInTheDocument();
    await userEvent.click(nextBtn);
    expect(sendMock).toHaveBeenCalledWith({ type: "flip", step: 1 });

    // Previous button is NOT rendered because hardware only flips forward
    expect(screen.queryByRole("button", { name: /previous/i })).not.toBeInTheDocument();
  });

  it("Integration 6: Website-generated OCR/TTS does not show Send to Device, while Device-generated history does", async () => {
    // 1. OcrTtsPanel (web upload) must not render "Send to Device"
    vi.mocked(createOcrTtsJob).mockResolvedValue({
      historyId: "hist-web-only",
      name: "web-doc.png",
      status: "COMPLETED",
      extractedText: "Teks dari unggahan web.",
      audioUrl: "https://s3.mock/web.mp3",
      imageUrl: "https://s3.mock/web.png",
      voice: "female",
      remark: null,
      errorMessage: null,
      createdAt: new Date().toISOString(),
    });

    const { unmount } = render(
      <MemoryRouter>
        <OcrTtsPanel />
      </MemoryRouter>,
    );

    const fakeFile = new File([new Uint8Array(50)], "web-doc.png", { type: "image/png" });
    useOcrTtsStore.getState().pick(fakeFile);
    await userEvent.click(screen.getByRole("button", { name: /convert to speech/i }));

    await waitFor(() => {
      expect(screen.getByText("Teks dari unggahan web.")).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /send to device/i })).not.toBeInTheDocument();
    unmount();

    // 2. HistoryDetailModal for a website-generated item -> no "Send to Device" button
    const webHistoryItem: ReadingHistory = {
      id: "hist-web-item",
      title: "Web Upload Doc",
      reader: "Khoiri",
      extractedText: "Teks hasil upload web.",
      audioUrl: "https://s3.mock/web.mp3",
      voice: "female",
      lang: "id",
      readAt: "2026-11-12T10:00:00Z",
      status: "done",
    };
    vi.mocked(getHistoryDetail).mockResolvedValue(webHistoryItem);

    const { unmount: unmountHistoryWeb } = render(
      <MemoryRouter>
        <HistoryTable items={[webHistoryItem]} />
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByRole("button", { name: /detail/i }));
    await waitFor(() => {
      expect(screen.getAllByText("Teks hasil upload web.")).toHaveLength(2);
    });
    expect(screen.queryByRole("button", { name: /send to device/i })).not.toBeInTheDocument();
    unmountHistoryWeb();

    // 3. HistoryDetailModal for a device-generated item -> renders "Send to Device" button
    const deviceHistoryItem: ReadingHistory = {
      id: "hist-dev-item",
      title: "Scan SR-RPI4-001",
      reader: "SR-RPI4-001",
      deviceSerial: "SR-RPI4-001",
      createdByDeviceId: "dev-uuid-1",
      extractedText: "Teks hasil pindaian alat fisik.",
      audioUrl: "https://s3.mock/dev.mp3",
      voice: "female",
      lang: "id",
      readAt: "2026-11-12T10:05:00Z",
      status: "done",
    };
    vi.mocked(getHistoryDetail).mockResolvedValue(deviceHistoryItem);

    render(
      <MemoryRouter>
        <HistoryTable items={[deviceHistoryItem]} />
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByRole("button", { name: /detail/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /send to device/i })).toBeInTheDocument();
    });
  });

  it("Integration 7: Web HTML5 <audio> player playbackRate dynamically follows speed set in DeviceControls / Session Store", async () => {
    useDeviceStore.getState().patchState({ speed: 1, volume: 80 });
    const sendMock = vi.fn();

    const deviceHistoryItem: ReadingHistory = {
      id: "hist-speed-test",
      title: "Speed Sync Book",
      reader: "SR-RPI4-001",
      deviceSerial: "SR-RPI4-001",
      createdByDeviceId: "dev-uuid-1",
      extractedText: "Uji kecepatan pemutar suara web.",
      audioUrl: "https://s3.mock/speed-test.mp3",
      voice: "female",
      lang: "id",
      readAt: "2026-11-12T10:10:00Z",
      status: "done",
    };
    vi.mocked(getHistoryDetail).mockResolvedValue(deviceHistoryItem);

    render(
      <MemoryRouter>
        <DeviceControls
          send={sendMock}
          status="open"
          mode="standby"
          page={1}
          volume={80}
          speed={1}
        />
        <HistoryTable items={[deviceHistoryItem]} />
      </MemoryRouter>,
    );

    // Open the detail modal containing the <audio> player
    await userEvent.click(screen.getByRole("button", { name: /detail/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /send to device/i })).toBeInTheDocument();
    });

    // Click the 1.5x preset button in DeviceControls
    const preset15Btn = screen.getByRole("button", { name: "1.5x" });
    await userEvent.click(preset15Btn);

    expect(useDeviceStore.getState().state?.speed).toBe(1.5);
    expect(sendMock).toHaveBeenCalledWith({ type: "tts_speed", value: 1.5 });

    // Verify the HTML5 <audio> element's playbackRate and defaultPlaybackRate updated to 1.5
    const audioElements = document.querySelectorAll("audio");
    const modalAudio = Array.from(audioElements).at(-1) as HTMLAudioElement;
    expect(modalAudio).toBeTruthy();
    expect(modalAudio.playbackRate).toBe(1.5);
    expect(modalAudio.defaultPlaybackRate).toBe(1.5);
  });
});
