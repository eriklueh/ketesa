import { render, screen } from "@testing-library/react";
import fetchMock from "jest-fetch-mock";
fetchMock.enableMocks();

jest.mock("./providers/auth", () => ({
  __esModule: true,
  default: {
    logout: jest.fn().mockResolvedValue(undefined),
    handleCallback: jest.fn().mockResolvedValue({ redirectTo: "/" }),
  },
}));

import App from "./App";

describe("App", () => {
  beforeEach(() => {
    // Reset all mocks before each test
    fetchMock.resetMocks();
    // Mock any fetch call to return empty JSON immediately
    fetchMock.mockResponseOnce(JSON.stringify({}));
  });

  it("renders", async () => {
    render(<App />);

    await screen.findAllByText("Loading...");
  });
});
