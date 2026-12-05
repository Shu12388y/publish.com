import {Campaign, Subscribers, Topic} from "@publish.com/database/db";

export type CreateTopic = {
  topicName: string;
  organizationID: string;
  status?: string;
};

export type UpdateTopic = {
  topicName?: string;
  status?: string;
};

export class TopicRepository {
  create(topic: CreateTopic) {
    return Topic.create(topic);
  }

  findAllByOrganization(organizationID: string) {
    return Topic.find({organizationID}).sort({createdAt: -1});
  }

  findById(organizationID: string, topicID: string) {
    return Topic.findOne({_id: topicID, organizationID});
  }

  updateById(
    organizationID: string,
    topicID: string,
    update: UpdateTopic,
  ) {
    return Topic.findOneAndUpdate(
      {_id: topicID, organizationID},
      {$set: update},
      {new: true, runValidators: true},
    );
  }

  async deleteById(organizationID: string, topicID: string) {
    const filter = {_id: topicID, organizationID};
    const topic = await Topic.findOne(filter).select({_id: 1}).lean();
    if (!topic) {
      return null;
    }

    const subscribers = await Subscribers.deleteMany({
      organizationId: organizationID,
      topicsubscriber: topic._id,
    });
    const campaigns = await Campaign.deleteMany({
      organizationId: organizationID,
      topic: topic._id,
    });
    const deletedTopic = await Topic.findOneAndDelete(filter);
    if (!deletedTopic) {
      throw new Error("Topic disappeared during cascade deletion");
    }

    return {
      topic: deletedTopic,
      deletedSubscribers: subscribers.deletedCount,
      deletedCampaigns: campaigns.deletedCount,
    };
  }
}
