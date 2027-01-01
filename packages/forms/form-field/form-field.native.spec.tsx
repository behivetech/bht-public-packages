import { render, screen } from "@testing-library/react-native";
import { StrictMode } from "react";
import {
  AccessibilityInfo,
  StyleSheet,
  Platform,
  Text,
  TextInput,
  View,
} from "react-native";
import { FormField } from "./form-field.native";

describe("FormField (native)", () => {
  it("renders the label, the control and the hint", () => {
    render(
      <FormField label="Email" hint="We never share it">
        <TextInput accessibilityLabel="Email" />
      </FormField>,
    );
    expect(screen.getByText("Email").type).toBe("Text");
    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByText("We never share it")).toBeTruthy();
  });

  it("shows the error instead of the hint, announced as an alert", () => {
    render(
      <FormField label="Email" hint="Hint" error="Required">
        <TextInput />
      </FormField>,
    );
    expect(screen.queryByText("Hint")).toBeNull();
    expect(screen.getByText("Required").props).toMatchObject({
      role: "alert",
      accessibilityLiveRegion: "assertive",
    });
  });

  describe("the announcement of an error", () => {
    const field = (error?: string) => (
      <FormField label="Email" error={error}>
        <TextInput />
      </FormField>
    );
    let announce: jest.SpyInstance;

    beforeEach(() => {
      announce = jest
        .spyOn(AccessibilityInfo, "announceForAccessibility")
        .mockImplementation(() => undefined);
      announce.mockClear();
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it("is spoken on iOS when the error appears or changes after mount, once each", () => {
      const { rerender } = render(field());

      rerender(field("Required"));
      rerender(field("Required"));
      rerender(field("Not an email"));
      expect(announce.mock.calls).toEqual([["Required"], ["Not an email"]]);
    });

    it("is not spoken for a field that mounts with an error", () => {
      render(field("Required"));
      expect(announce).not.toHaveBeenCalled();
    });

    it("is not spoken for a field that mounts with an error under StrictMode, where the mount effects run twice", () => {
      render(<StrictMode>{field("Required")}</StrictMode>);
      expect(announce).not.toHaveBeenCalled();
    });

    it("is spoken once for a change under StrictMode, and again when the same error comes back", () => {
      const { rerender } = render(<StrictMode>{field()}</StrictMode>);

      rerender(<StrictMode>{field("Required")}</StrictMode>);
      rerender(<StrictMode>{field()}</StrictMode>);
      rerender(<StrictMode>{field("Required")}</StrictMode>);
      expect(announce.mock.calls).toEqual([["Required"], ["Required"]]);
    });

    it("is left to the live region on Android", () => {
      jest.replaceProperty(Platform, "OS", "android");
      const { rerender } = render(field());

      rerender(field("Required"));
      expect(announce).not.toHaveBeenCalled();
    });
  });

  it("keeps the required marker out of the label text and hides it from assistive technology", () => {
    render(
      <FormField label="Name" required>
        <TextInput />
      </FormField>,
    );
    expect(screen.getByText("Name").props.children).toBe("Name");
    expect(
      screen.getByText("*", { includeHiddenElements: true }).props,
    ).toMatchObject({
      "aria-hidden": true,
    });
  });

  it("renders no label when omitted, and applies the style it is given", () => {
    render(
      <FormField testID="root" style={{ opacity: 0.5 }}>
        <TextInput />
      </FormField>,
    );
    expect(screen.UNSAFE_queryAllByType(Text)).toHaveLength(0);
    expect(screen.UNSAFE_queryAllByType(View)).toHaveLength(1);
    expect(
      StyleSheet.flatten(screen.getByTestId("root").props.style),
    ).toMatchObject({ flexDirection: "column", opacity: 0.5 });
  });
});
