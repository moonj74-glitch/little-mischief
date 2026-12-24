/* LITTLE MISCHIEF — which story content this build includes.
 * This full development build includes everything, drafts too, so Jason and the reviewers can play it all.
 * The public beta candidate is made by tools/build-beta.cjs, which replaces this file with tools/beta-content.js:
 * there, content that Jason has not approved yet stays out. Nothing is deleted; flipping a flag brings it back.
 *   chapter2        Chapter 2 · Public Comment, including the DRAFT Montgomery bus boycott history mural.
 *   draftLines      the DRAFT lines that change by chapter (improvement-plan step 5) and the billboard's draft slogans.
 *                   Off: every neighbor and place keeps the FOUNDATIONv11 line.
 *   draftRehearsal  the DRAFT rehearsal with tempting wrong answers and a shrinking crew (improvement-plan step 4).
 *                   Off: the FOUNDATIONv11 rehearsal options.
 *   roadmap         everything the roadmap line added (November 23 to December 19, 2026): Chapter 3, the rooms you can walk into,
 *                   errands, planters, Hillside, the draft history binders, the workshops, the law library and hearing (wording
 *                   held), and the gentler presentation. Off: none of it can be reached, and the beta leaves legality.js out.
 */
window.MischiefContent=Object.freeze({build:'full development build',chapter2:true,draftLines:true,draftRehearsal:true,roadmap:true});
