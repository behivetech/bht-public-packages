import { render, screen, fireEvent } from "@testing-library/react";
import { FileDropzone } from "./file-dropzone.js";

function makeFile(name: string) {
  return new File(["content"], name, { type: "text/plain" });
}

describe("FileDropzone", () => {
  it("renders the label", () => {
    render(<FileDropzone onFiles={() => {}} label="Drop it here" />);
    expect(screen.getByText("Drop it here")).toBeTruthy();
  });

  it("renders a default label when none is given", () => {
    render(<FileDropzone onFiles={() => {}} />);
    expect(screen.getByText(/drag and drop files here/i)).toBeTruthy();
  });

  it("calls onFiles with the dropped files", () => {
    const handleFiles = vi.fn();
    render(<FileDropzone onFiles={handleFiles} />);
    const file = makeFile("photo.jpg");

    fireEvent.drop(screen.getByRole("button"), {
      dataTransfer: { files: [file] },
    });

    expect(handleFiles).toHaveBeenCalledWith([file]);
  });

  it("calls onFiles when a file is chosen via the hidden input", () => {
    const handleFiles = vi.fn();
    const { container } = render(<FileDropzone onFiles={handleFiles} />);
    const file = makeFile("doc.pdf");
    const input = container.querySelector('input[type="file"]')!;

    fireEvent.change(input, { target: { files: [file] } });

    expect(handleFiles).toHaveBeenCalledWith([file]);
  });
});
