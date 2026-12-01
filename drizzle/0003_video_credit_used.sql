ALTER TABLE "video_credit" ADD COLUMN "used_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "video_credit" ADD COLUMN "order_id" text;--> statement-breakpoint
ALTER TABLE "video_credit" ADD CONSTRAINT "video_credit_order_id_video_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."video_order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_credit" ADD CONSTRAINT "video_credit_order" UNIQUE("order_id");--> statement-breakpoint
ALTER TABLE "video_credit" ADD CONSTRAINT "video_credit_used_with_order" CHECK (("video_credit"."used_at" is null) = ("video_credit"."order_id" is null));