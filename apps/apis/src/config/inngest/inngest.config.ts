import { z } from "zod";
import { Inngest } from "inngest";
import { CampaignRepository } from "../../services/campaign-services/repo/campaign.repo.js";
import {
  isValidCampaignID,
  escapeHtml,
} from "../../services/campaign-services/helper/campaign.helper.js";
import { sendCampaignEmailBatch } from "../ses/ses.config.js";

export const client = new Inngest({
  id: "my-application",
});

const campaignRunEventSchema = z.object({
  campaignID: z.string().refine(isValidCampaignID),
  organizationID: z.string().min(1),
});

const campaigns = new CampaignRepository();
const recipientsPerBatch = 50;

const publisherFn = client.createFunction(
  {
    id: "publish-emails",
    name: "Publish campaign emails",
    triggers: { event: "event/publish.emails" },
  },
  async ({ event, step }) => {
    const { campaignID, organizationID } = campaignRunEventSchema.parse(
      event.data,
    );
    const campaign = await step.run("load-campaign", () =>
      campaigns.findByIdForRun(organizationID, campaignID),
    );
    if (!campaign) {
      throw new Error("Campaign not found for email delivery");
    }

    const recipients = await step.run("load-eligible-recipients", () =>
      campaigns.findEligibleRecipients(
        organizationID,
        campaign.topic?.toString(),
      ),
    );
    const html = `<div style="white-space: pre-wrap">${escapeHtml(campaign.content)}</div>`;

    for (
      let offset = 0;
      offset < recipients.length;
      offset += recipientsPerBatch
    ) {
      const batch = recipients
        .slice(offset, offset + recipientsPerBatch)
        .map((recipient) => recipient.email);
      const batchNumber = Math.floor(offset / recipientsPerBatch) + 1;
        console.log(batchNumber)
    //   await step.run(`send-campaign-batch-${batchNumber}`, () =>
    //     sendCampaignEmailBatch({
    //       recipients: batch,
    //       subject: campaign.subject,
    //       html,
    //       text: campaign.content,
    //     }),
    //   );
    }

    return { sentCount: recipients.length };
  },
);

export const functions = [publisherFn];
