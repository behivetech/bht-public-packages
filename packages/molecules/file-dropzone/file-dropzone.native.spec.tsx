import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { getDocumentAsync } from "expo-document-picker";
import { StyleSheet, Text } from "react-native";
import { FileDropzone } from "./file-dropzone.native";

jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));

const pick = getDocumentAsync as jest.Mock;
const asset = {
  uri: "file:///cache/a.pdf",
  name: "a.pdf",
  size: 12,
  mimeType: "application/pdf",
  lastModified: 1,
};

describe("FileDropzone (native)", () => {
  beforeEach(() => pick.mockReset());

  it("is a button with the default prompt", () => {
    render(<FileDropzone onFiles={jest.fn()} />);
    expect(
      screen.getByRole("button", { name: "Tap to choose files" }),
    ).toBeTruthy();
  });

  it("names the button by a text label, and renders a node label as it is", () => {
    const { rerender } = render(
      <FileDropzone onFiles={jest.fn()} label="Add photos" />,
    );

    expect(screen.getByRole("button", { name: "Add photos" })).toBeTruthy();
    expect(screen.getByText("Add photos").type).toBe("Text");
    rerender(
      <FileDropzone
        onFiles={jest.fn()}
        label={<Text>Pick</Text>}
        accessibilityLabel="Attach"
      />,
    );
    expect(screen.getByRole("button", { name: "Attach" })).toBeTruthy();
    expect(screen.getByText("Pick")).toBeTruthy();
  });

  it("lets the caller's accessibility label win over the text label", () => {
    render(
      <FileDropzone
        onFiles={jest.fn()}
        label="Add"
        accessibilityLabel="Attach a file"
      />,
    );
    expect(screen.getByRole("button", { name: "Attach a file" })).toBeTruthy();
  });

  it("opens the picker and reports the files it returns, without the picker's extras", async () => {
    pick.mockResolvedValue({ canceled: false, assets: [asset] });
    const onFiles = jest.fn();

    render(<FileDropzone onFiles={onFiles} />);
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(pick).toHaveBeenCalledWith({
      type: ["*/*"],
      multiple: true,
      copyToCacheDirectory: true,
    });
    expect(onFiles).toHaveBeenCalledWith([
      { uri: asset.uri, name: "a.pdf", size: 12, mimeType: "application/pdf" },
    ]);
  });

  it("passes the MIME types of accept and drops the extensions of the web", async () => {
    pick.mockResolvedValue({ canceled: true, assets: null });

    render(
      <FileDropzone
        onFiles={jest.fn()}
        accept="image/*, application/pdf, .heic"
        multiple={false}
      />,
    );
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(pick).toHaveBeenCalledWith(
      expect.objectContaining({
        type: ["image/*", "application/pdf"],
        multiple: false,
      }),
    );
  });

  it("offers any file when accept holds no MIME type", async () => {
    pick.mockResolvedValue({ canceled: true, assets: null });

    render(<FileDropzone onFiles={jest.fn()} accept=".pdf" />);
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(pick).toHaveBeenCalledWith(
      expect.objectContaining({ type: ["*/*"] }),
    );
  });

  it("reports nothing when the person cancels", async () => {
    pick.mockResolvedValue({ canceled: true, assets: null });
    const onFiles = jest.fn();

    render(<FileDropzone onFiles={onFiles} />);
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("leaves out a file whose type accept does not name, and names it to onError", async () => {
    const drawing = {
      ...asset,
      name: "logo.ai",
      mimeType: "application/postscript",
    };
    const photo = { ...asset, name: "a.png", mimeType: "image/png" };
    const onFiles = jest.fn();
    const onError = jest.fn();

    pick.mockResolvedValue({
      canceled: false,
      assets: [photo, drawing, asset],
    });
    render(
      <FileDropzone
        accept="image/*,application/pdf"
        onFiles={onFiles}
        onError={onError}
      />,
    );
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(
      onFiles.mock.calls[0][0].map((file: { name: string }) => file.name),
    ).toEqual(["a.png", "a.pdf"]);
    expect(onError.mock.calls[0][0].message).toBe(
      "Not an accepted file type: logo.ai",
    );
  });

  it("reports a failure to onError and can be pressed again", async () => {
    const failure = new Error("no permission");
    const onError = jest.fn();

    pick
      .mockRejectedValueOnce(failure)
      .mockResolvedValue({ canceled: true, assets: null });
    render(<FileDropzone onFiles={jest.fn()} onError={onError} />);
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(onError).toHaveBeenCalledWith(failure);
    await act(async () => fireEvent.press(screen.getByRole("button")));
    expect(pick).toHaveBeenCalledTimes(2);
  });

  it("is busy and ignores a second press while the picker is open", async () => {
    let finish: (value: unknown) => void = () => undefined;

    pick.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<FileDropzone onFiles={jest.fn()} />);
    fireEvent.press(screen.getByRole("button"));
    expect(screen.getByRole("button", { busy: true })).toBeTruthy();
    fireEvent.press(screen.getByRole("button"));
    expect(pick).toHaveBeenCalledTimes(1);
    await act(async () => finish({ canceled: true, assets: null }));
    expect(screen.getByRole("button", { busy: false })).toBeTruthy();
  });

  it("opens the picker once for two presses in the same frame", async () => {
    pick.mockResolvedValue({ canceled: true, assets: null });
    render(<FileDropzone onFiles={jest.fn()} />);
    const button = screen.getByRole("button");

    await act(async () => {
      fireEvent.press(button);
      fireEvent.press(button);
    });
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it("passes the consumer's handlers and hit area on, after the block's own", () => {
    const onPressIn = jest.fn();

    render(
      <FileDropzone onFiles={jest.fn()} onPressIn={onPressIn} hitSlop={8} />,
    );
    const button = screen.getByRole("button");
    const resting = StyleSheet.flatten(button.props.style).borderTopColor;

    fireEvent(button, "pressIn");
    expect(onPressIn).toHaveBeenCalledTimes(1);
    // the block's own handler ran too: the border takes the primary color while it is pressed
    expect(
      StyleSheet.flatten(screen.getByRole("button").props.style).borderTopColor,
    ).not.toBe(resting);
    expect(button.props.hitSlop).toBe(8);
  });
});
