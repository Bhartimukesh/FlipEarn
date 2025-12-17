import { Inngest } from "inngest";
import prisma from "../configs/prisma.js";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "profile-marketplace" });

// inngest fun. to save user data to a database
const syncUserCreation = inngest.createFunction(
  { id: "sync-user-from-clerk" },
  { event: "clerk/user.created" },
  async ({ event}) => {
      const {data} = event

      //check if user already exists in the database
      const user = await prisma.user.findFirst({
        where: {id: data.id}
      })

      if(user){
        //update user data if it exists
        await prisma.user.update({
            where: {id: data.id},
            data: {
                email: data?.email_addresses[0]?.email_address,
                name: data?.first_name + " " + data?.last_name,
                image: data?.image_url,
            }
        })
        return;
      }
      await prisma.user.create({
         data: {
                id: data_id,
                email: data?.email_addresses[0]?.email_address,
                name: data?.first_name + " " + data?.last_name,
                image: data?.image_url,
            }
      })
  },
);

// inngest function to delete user from database
const syncUserDeletion = inngest.createFunction(
  { id: "delete-user-from-clerk" },
  { event: "clerk/user.deleted" },
  async ({ event}) => {
      const {data} = event

    const listings = await prisma.listing.findMany({
        where: {owenerId: data.id}
    })

    const chats = await prisma.chat.findMany({
        where:{OR: [{owenerUserId: data.id}, {chatUserID: data_id}]} 
    })

    const transactions = await prisma.transaction.findMany({
        where: {owenerId: data.id}
    })

    if(listings.length === 0 && chats.length === 0 && transactions.length === 0){
        await prisma.user.delete({where: {id: data_id}})
    }else{
        await prisma.listing.updateMany({
            where: {owenerId: data_id},
            data: {status: "inactive"}
        })
    }

     
      
  },
);

// inngest fun to update user data in database
const syncUserUpdation = inngest.createFunction(
  { id: "update-user-from-clerk" },
  { event: "clerk/user.updated" },
  async ({ event}) => {
      const {data} = event

      await prisma.user.update({
        where: {id: data.id},
         data: {
                email: data?.email_addresses[0]?.email_address,
                name: data?.first_name + " " + data?.last_name,
                image: data?.image_url,
            }
      })
  },
);


// Create an empty array where we'll export future Inngest functions
export const functions = [syncUserCreation, syncUserDeletion, syncUserUpdation];