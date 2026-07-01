import { Router, Request, Response } from 'express';
import crypto from 'crypto';

const router = Router();

router.post('/github', async (req: Request, res: Response) => {
  const signature = req.headers['x-hub-signature-256'] as string;
  const event = req.headers['x-github-event'] as string;
  const delivery = req.headers['x-github-delivery'] as string;

  console.log(`GitHub webhook received: ${event} (${delivery})`);

  if (event === 'push') {
    const { repository, commits, head_commit } = req.body;
    console.log(`Push to ${repository?.full_name}: ${commits?.length} commits`);
  }

  if (event === 'pull_request') {
    const { action, pull_request, repository } = req.body;
    console.log(`PR ${action}: ${pull_request?.title} in ${repository?.full_name}`);
  }

  if (event === 'issues') {
    const { action, issue, repository } = req.body;
    console.log(`Issue ${action}: ${issue?.title} in ${repository?.full_name}`);
  }

  res.status(200).json({ received: true, event, delivery });
});

router.post('/slack', async (req: Request, res: Response) => {
  const { type, challenge, event, team_id } = req.body;

  if (type === 'url_verification') {
    return res.json({ challenge });
  }

  console.log(`Slack webhook received: ${type} from team ${team_id}`);

  if (event?.type === 'message' && !event.subtype) {
    console.log(`Slack message from user ${event.user}: ${event.text}`);
  }

  if (event?.type === 'app_mention') {
    console.log(`Slack app mention by ${event.user}: ${event.text}`);
  }

  res.status(200).json({ received: true });
});

router.post('/jira', async (req: Request, res: Response) => {
  const { webhookEvent, user, issue, project } = req.body;

  console.log(`Jira webhook received: ${webhookEvent}`);

  if (webhookEvent?.startsWith('jira:issue_')) {
    console.log(`Jira issue event: ${issue?.key} - ${issue?.fields?.summary}`);
  }

  if (webhookEvent === 'project') {
    console.log(`Jira project event: ${project?.key} - ${project?.name}`);
  }

  res.status(200).json({ received: true });
});

export default router;
