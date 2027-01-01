import { getInput, setFailed } from "@actions/core";
import { context, getOctokit } from "@actions/github"; 

export async function run() {
    const token = getInput("gh-token").trim();
    const runid = getInput("run-id").trim();
    const remoterepo = getInput("remote-repo").trim();
    const remotebranch = getInput("remote-branch").trim();
    const payload = getInput("payload");

    const octoKit = getOctokit(token);

    try{  
        if (!token) throw new Error("gh-token is required");
        if (!runid) throw new Error("run-id is required");
        if (!payload) throw new Error("payload is required");

        const parsedPayload = JSON.parse(payload);
        
        if(!remoterepo && !remotebranch)
        {
            const result = await octoKit.rest.actions.createWorkflowDispatch({
                owner: context.repo.owner,
                repo: context.repo.repo,
                workflow_id: runid,
                ref: context.ref.replace("refs/heads/",""),
                inputs: parsedPayload,
                headers: {
                'X-GitHub-Api-Version': '2022-11-28'
                }
            })
            console.log(result);
        }
        else if(remoterepo && remotebranch)
        {
            const result = await octoKit.rest.actions.createWorkflowDispatch({
                owner: remoterepo.split("/")[0],
                repo: remoterepo.split("/")[1],
                workflow_id: runid,
                ref: remotebranch,
                inputs: parsedPayload,
                headers: {
                'X-GitHub-Api-Version': '2022-11-28'
                }
            })
            console.log(result);
        }
        else{
            throw new Error("PLease provide valid inputs; remote-repo or remote-branch is missing");
        }

    }   catch(error){
        setFailed((error as Error)?.message ?? "Unknown error");
    }
    
}

if(!process.env.JEST_WORKER_ID){
    run();
}