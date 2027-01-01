import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { getInput, setFailed } from "@actions/core";
import { getOctokit } from "@actions/github";
import { run } from "./index";

jest.mock("@actions/core", () => ({
  getInput: jest.fn(),
  setFailed: jest.fn(),
}));

jest.mock("@actions/github", () => ({
  context: {
    repo: { owner: "owner", repo: "repo" },
    ref: "refs/heads/main",
  },
  getOctokit: jest.fn(),
}));

describe("run", () => {
  let createWorkflowDispatch: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    createWorkflowDispatch = jest.fn();
    (getOctokit as jest.Mock).mockReturnValue({
      rest: {
        actions: { createWorkflowDispatch },
      },
    });
  });

  function setInputs(values: Record<string, string>) {
    (getInput as jest.MockedFunction<typeof getInput>).mockImplementation(
      (name: string) => values[name] ?? "",
    );
  }

  it("dispatches a workflow in the current repository", async () => {
    setInputs({
      "gh-token": "token",
      "run-id": "build.yml",
      payload: '{"environment":"dev"}',
    });

    await run();

    expect(createWorkflowDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: "owner",
        repo: "repo",
        workflow_id: "build.yml",
        ref: "main",
        inputs: { environment: "dev" },
      }),
    );
    expect(setFailed).not.toHaveBeenCalled();
  });

  it("dispatches a workflow in a remote repository", async () => {
    setInputs({
      "gh-token": "token",
      "run-id": "deploy.yml",
      payload: "{}",
      "remote-repo": "other/repository",
      "remote-branch": "release",
    });

    await run();

    expect(createWorkflowDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: "other",
        repo: "repository",
        ref: "release",
      }),
    );
  });

  it("fails clearly for missing required inputs", async () => {
    setInputs({});

    await run();

    expect(setFailed).toHaveBeenCalledWith("gh-token is required");
  });
});
