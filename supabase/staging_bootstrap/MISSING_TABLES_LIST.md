MISSING tables (production only) vs migrations 001-019:
(List generated from analysis)

Missing = present in production public list but not created by 001-019 migrations.

Final array format (for reference):
array[
  'activity_logs','ai_recommendations','contacts','email_analytics','email_sync','email_templates','follow_up_reminders',
  'freelance_client_list','freelance_daily_stats','freelance_intent_links','freelance_jobs','freelance_platforms',
  'freelance_proposal_templates','freelance_proposals','freelance_saved_searches','freelance_scraper_runs',
  'freelancing_activity_log','freelancing_clients','freelancing_email_templates','freelancing_follow_ups',
  'freelancing_notifications','freelancing_outreach','freelancing_reports','freelancing_scheduled_emails',
  'freelancing_sequences','freelancing_templates','gmail_sync_status','intent_companies','intent_company_contacts',
  'intent_contact_blacklist','intent_conversation_history','intent_data_sources','intent_discoveries','intent_meetings',
  'intent_notifications','intent_outreach','intent_outreach_settings','intent_outreach_stats','intent_score_history',
  'intent_signals','interview_answers','interview_prep','interview_questions','job_application_history',
  'job_email_threads','job_follow_up_reminders','job_stage_order','jobs','learning_paths','learning_progress',
  'map_discovered_businesses','map_discovery_email_queue','map_discovery_runs','map_discovery_settings',
  'organization_activity','organization_invites','organization_jobs','organization_members','organization_shared_jobs',
  'organizations','outreach_analytics','outreach_emails','outreach_sequences','outreach_templates','proposal_templates',
  'user_achievements','user_freelance_profile','user_freelance_profiles','user_icp_config','user_platform_connections',
  'user_platform_credentials','user_profiles','user_resumes','user_roles','user_skills','user_subscriptions','whatsapp_settings'
]

Dependencies note: 'jobs' and 'contacts' are referenced in other tables (FKs/policies may exist in app code). 
Check staging after bootstrap: missing FKs/enums may require DDL extraction from production.
