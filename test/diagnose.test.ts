import { afterEach, describe, expect, it, vi } from "vitest";
import { SipClient } from "../src/index.js";
import type { ISipProvider } from "../src/index.js";

const credentials = {
    domain: "example.com",
    phone: "1000",
    secret: "x",
    server: "wss://example.com/ws",
};

function createClient() {
    const provider = {
        register: vi.fn().mockResolvedValue(undefined),
        unregister: vi.fn().mockResolvedValue(undefined),
        call: vi.fn(),
        answer: vi.fn(),
        sendMessage: vi.fn().mockResolvedValue(undefined),
    } satisfies ISipProvider;
    return new SipClient(credentials, { customProvider: provider });
}

const mediaDevices = () => (globalThis.navigator as any).mediaDevices;

function stubDevices(devices: Partial<MediaDeviceInfo>[]) {
    mediaDevices().enumerateDevices = () => Promise.resolve(devices);
}

function stubPermissions(state?: PermissionState) {
    if (!state) {
        delete (globalThis.navigator as any).permissions;
        return;
    }
    (globalThis.navigator as any).permissions = {
        query: () => Promise.resolve({ state }),
    };
}

afterEach(() => {
    stubPermissions(undefined);
});

describe("SipClient.diagnose() microphone permission", () => {
    it("trusts the Permissions API even when the browser hides device labels", async () => {
        stubPermissions("granted");
        stubDevices([{ kind: "audioinput", deviceId: "mic-1", label: "" }]);

        const diagnostics = await createClient().diagnose();

        expect(diagnostics.hasMicrophonePermission).toBe(true);
    });

    it("reports no permission when the Permissions API says it was denied", async () => {
        stubPermissions("denied");
        stubDevices([
            { kind: "audioinput", deviceId: "mic-1", label: "Headset USB" },
        ]);

        const diagnostics = await createClient().diagnose();

        expect(diagnostics.hasMicrophonePermission).toBe(false);
    });

    it("falls back to device labels when the Permissions API is unavailable", async () => {
        stubDevices([
            { kind: "audioinput", deviceId: "mic-1", label: "Headset USB" },
        ]);

        const granted = await createClient().diagnose();

        stubDevices([{ kind: "audioinput", deviceId: "mic-1", label: "" }]);

        const notGranted = await createClient().diagnose();

        expect([
            granted.hasMicrophonePermission,
            notGranted.hasMicrophonePermission,
        ]).toEqual([true, false]);
    });
});
