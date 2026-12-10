import { describe, expect, it, vi } from "vitest";
import { SipClient } from "../src/index.js";
import type { ISipProvider, ISipSession } from "../src/index.js";

const credentials = {
    domain: "example.com",
    phone: "1000",
    secret: "x",
    server: "wss://example.com/ws",
};

type Listeners = Map<string, ((...args: unknown[]) => void)[]>;

function sessionWithBus(id: string) {
    const listeners: Listeners = new Map();
    const session = {
        id,
        on: (event: string, listener: (...args: unknown[]) => void) => {
            const existing = listeners.get(event) ?? [];
            existing.push(listener);
            listeners.set(event, existing);
            return () => undefined;
        },
    } as unknown as ISipSession;
    const emit = (event: string) =>
        (listeners.get(event) ?? []).forEach((listener) => listener());
    return { session, emit };
}

async function clientWith(session: ISipSession) {
    const provider = {
        register: vi.fn().mockResolvedValue(undefined),
        unregister: vi.fn().mockResolvedValue(undefined),
        call: vi.fn().mockResolvedValue(session),
        answer: vi.fn(),
        sendMessage: vi.fn().mockResolvedValue(undefined),
    } satisfies ISipProvider;
    const client = new SipClient(credentials, { customProvider: provider });
    await client.connect();
    return client;
}

describe("SipClient session tracking", () => {
    it("keeps onTerminate readable as the callback the app assigned", async () => {
        const { session } = sessionWithBus("s1");
        const client = await clientWith(session);
        const tracked = await client.dial("1001");
        const handler = vi.fn();

        tracked.onTerminate = handler;

        expect(tracked.onTerminate).toBe(handler);
    });

    it("drops the session from the list when its 'terminated' event fires", async () => {
        const { session, emit } = sessionWithBus("s1");
        const client = await clientWith(session);
        await client.dial("1001");
        expect(client.getSessions()).toHaveLength(1);

        emit("terminated");

        expect(client.getSessions()).toHaveLength(0);
        expect(client.activeSession).toBeUndefined();
    });

    it("still drops a legacy session that only reports onTerminate", async () => {
        const legacy = { id: "s2" } as unknown as ISipSession;
        const client = await clientWith(legacy);
        const tracked = await client.dial("1001");
        expect(client.getSessions()).toHaveLength(1);

        tracked.onTerminate?.();

        expect(client.getSessions()).toHaveLength(0);
    });
});
