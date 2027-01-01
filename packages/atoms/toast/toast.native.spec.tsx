import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { dismissToast, showToast, Toast } from "./toast.native";

describe("Toast (native)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("shows a toast queued with showToast, and returns its id", () => {
    render(<Toast />);
    let id = "";

    act(() => {
      id = showToast({ title: "Saved", description: "All changes stored" });
    });
    expect(id).not.toBe("");
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(screen.getByText("All changes stored")).toBeTruthy();
  });

  it("shows nothing until a toast is queued, and stops listening when it unmounts", () => {
    const { unmount } = render(<Toast />);

    expect(screen.queryByText("Saved")).toBeNull();
    unmount();
    // a toast queued while no `Toast` is mounted is dropped, as on the web, not shown by the next one
    act(() => {
      showToast({ title: "Late" });
    });
    render(<Toast />);
    expect(screen.queryByText("Late")).toBeNull();
  });

  it("dismisses itself after the duration", () => {
    render(<Toast duration={1000} />);
    act(() => {
      showToast({ title: "Saved" });
    });
    act(() => {
      jest.advanceTimersByTime(999);
    });
    expect(screen.getByText("Saved")).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("closes from its dismiss control", () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Saved" });
    });
    fireEvent.press(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("closes early with dismissToast, and ignores an id that is gone", () => {
    render(<Toast />);
    let id = "";

    act(() => {
      id = showToast({ title: "Offline", variant: "error" });
    });
    act(() => dismissToast(id));
    expect(screen.queryByText("Offline")).toBeNull();
    act(() => dismissToast(id));
  });

  it("runs the action, then dismisses", () => {
    const onClick = jest.fn();

    render(<Toast />);
    act(() => {
      showToast({ title: "Deleted", action: { label: "Undo", onClick } });
    });
    fireEvent.press(screen.getByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Deleted")).toBeNull();
  });

  it("is an alert for an error or a warning and a status otherwise", () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Offline", variant: "error" });
      showToast({ title: "Low space", variant: "warning" });
      showToast({ title: "Saved", variant: "success" });
    });
    // the elements the screen reader sees: the host views, not the components that render them
    const withRole = (role: string) =>
      screen
        .UNSAFE_getAllByProps({ role })
        .filter((element) => typeof element.type === "string");
    const alerts = withRole("alert");
    const statuses = withRole("status");

    expect(alerts).toHaveLength(2);
    expect(
      alerts.every(
        (alert) => alert.props.accessibilityLiveRegion === "assertive",
      ),
    ).toBe(true);
    expect(statuses).toHaveLength(1);
    expect(statuses[0].props.accessibilityLiveRegion).toBe("polite");
  });

  it("does not announce on Android, where the live region speaks", () => {
    const announce = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => undefined);

    announce.mockClear();
    jest.replaceProperty(Platform, "OS", "android");
    render(<Toast />);
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(announce).not.toHaveBeenCalled();
  });

  it("announces itself on iOS, which has no live regions", () => {
    const announce = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => undefined);

    render(<Toast />);
    act(() => {
      showToast({ title: "Saved", description: "All changes stored" });
    });
    expect(announce).toHaveBeenCalledWith("Saved. All changes stored");
  });

  it("names the dismiss control from dismissLabel", () => {
    render(<Toast dismissLabel="Descartar" />);
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(screen.queryByLabelText("Dismiss")).toBeNull();
    fireEvent.press(screen.getByLabelText("Descartar"));
    expect(screen.queryByText("Saved")).toBeNull();
  });
});
