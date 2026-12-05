import { Campaign, Subscribers, Topic } from "@publish.com/database/db";

export type CreateCampaign = {
  organizationId: string;
  topic?: string;
  subject: string;
  content: string;
  status?: string;
  isSchedule?: boolean;
  scheduleTime?: string;
  timezone?: string;
};

export type UpdateCampaign = Partial<Omit<CreateCampaign, "organizationId">>;

export class CampaignRepository {
  hasActiveTopic(organizationID: string, topicID?: string) {
    return Topic.exists({
      organizationID,
      ...(topicID ? { _id: topicID } : {}),
      $or: [{ status: { $regex: /^active$/i } }, { status: "1" }],
    });
  }

  create(campaign: CreateCampaign) {
    return Campaign.create(campaign);
  }

  findAllByOrganization(organizationId: string) {
    return Campaign.find({ organizationId })
      .populate("topic", "topicName")
      .sort({ createdAt: -1 });
  }

  findById(organizationId: string, campaignID: string) {
    return Campaign.findOne({ organizationId, _id: campaignID }).populate(
      "topic",
      "topicName",
    );
  }

  findByIdForRun(organizationId: string, campaignID: string) {
    return Campaign.findOne({ organizationId, _id: campaignID }).lean();
  }

  findEligibleRecipients(organizationId: string, topic?: string) {
    return Subscribers.find({
      organizationId,
      isActive: true,
      isVerified: true,
      ...(topic ? { topicsubscriber: topic } : {}),
    })
      .select({ email: 1, _id: 0 })
      .lean();
  }

  updateById(
    organizationId: string,
    campaignID: string,
    update: UpdateCampaign,
  ) {
    return Campaign.findOneAndUpdate(
      { organizationId, _id: campaignID },
      { $set: update },
      { new: true, runValidators: true },
    ).populate("topic", "topicName");
  }

  deleteById(organizationId: string, campaignID: string) {
    return Campaign.findOneAndDelete({ organizationId, _id: campaignID });
  }
}
