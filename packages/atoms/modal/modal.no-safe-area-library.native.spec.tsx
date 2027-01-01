import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { Modal } from "./modal.native";

// An app that does not have `react-native-safe-area-context`: the library is an optional peer, and looking for
// it fails the way a module that is not installed does.
jest.mock("react-native-safe-area-context", () => {
  throw new Error("Cannot find module 'react-native-safe-area-context'");
});

describe("Modal (native): an app without the safe-area library", () => {
  it("opens and fills the screen as before, and does not throw", async () => {
    render(
      <Modal title="Settings" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    // the question whether the library is there has been answered by now
    await act(async () => undefined);
    const style = StyleSheet.flatten(
      screen.getByLabelText("Settings").props.style,
    );

    expect(screen.getByText("Body")).toBeTruthy();
    expect(style).toMatchObject({ position: "absolute", top: 0, bottom: 0 });
    expect(style).not.toHaveProperty("paddingTop");
    expect(style).not.toHaveProperty("paddingBottom");
  });
});
