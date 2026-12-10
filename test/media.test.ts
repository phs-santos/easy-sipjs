import { describe, expect, it, vi } from "vitest";
import { assignStream, releaseElement } from "../src/core/media.js";

function fakeElement() {
    return {
        autoplay: false,
        srcObject: null,
        volume: 1,
        play: vi.fn().mockResolvedValue(undefined),
        pause: vi.fn(),
    } as unknown as HTMLMediaElement;
}

function fakeStream() {
    return {
        onaddtrack: null,
        onremovetrack: null,
    } as unknown as MediaStream;
}

describe("releaseElement", () => {
    it("clears the track listeners it attached to the stream", () => {
        const element = fakeElement();
        const stream = fakeStream();
        assignStream(stream, element);
        expect(stream.onaddtrack).toBeTypeOf("function");

        releaseElement(element);

        expect(stream.onaddtrack).toBeNull();
        expect(stream.onremovetrack).toBeNull();
    });

    it("does not play a released element when a track changes later", () => {
        const element = fakeElement();
        const stream = fakeStream();
        assignStream(stream, element);
        releaseElement(element);
        const playsSoFar = vi.mocked(element.play).mock.calls.length;

        stream.onaddtrack?.(new Event("addtrack") as MediaStreamTrackEvent);

        expect(element.play).toHaveBeenCalledTimes(playsSoFar);
    });
});
