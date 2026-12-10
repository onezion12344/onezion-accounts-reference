import { describe, expect, it } from "vitest";
import { describeUserAgent } from "@/lib/user-agent";

describe("device labels", () => {
  it("labels common browsers and operating systems", () => {
    expect(
      describeUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
      ),
    ).toBe("Chrome on Windows");

    expect(
      describeUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
      ),
    ).toBe("Safari on macOS");

    expect(
      describeUserAgent(
        "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0",
      ),
    ).toBe("Firefox on Linux");
  });

  it("handles iPhone, Edge and curl", () => {
    expect(
      describeUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("Safari on iOS");

    expect(
      describeUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 Edg/126.0",
      ),
    ).toBe("Edge on Windows");

    expect(describeUserAgent("curl/8.5.0")).toBe("curl");
  });

  it("falls back safely", () => {
    expect(describeUserAgent(null)).toBe("Unknown device");
    expect(describeUserAgent("something-weird")).toBe("Unknown device");
  });
});
