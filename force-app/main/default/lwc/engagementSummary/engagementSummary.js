import { LightningElement, api, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';
import getEngagementData from '@salesforce/apex/EngagementSummaryController.getEngagementData';
import createFollowUpTask from '@salesforce/apex/EngagementSummaryController.createFollowUpTask';

export default class EngagementSummary extends LightningElement {

    @api recordId;

    isLoading = false;
    opportunityAmount = 'N/A';
    completedTaskCount = 0;
    upcomingEventCount = 0;
    engagementName = '';
    error = null;
    wiredResult;

    @wire(getEngagementData, { engagementId: '$recordId' })
    wiredEngagementData(result) {
        this.wiredResult = result;

        if (result.data) {
            const data = result.data;
            this.engagementName     = data.engagementName;
            this.completedTaskCount = data.completedTaskCount;
            this.upcomingEventCount = data.upcomingEventCount;

            this.opportunityAmount = data.opportunityAmount != null
                ? new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD'
                  }).format(data.opportunityAmount)
                : 'N/A';

            this.error = null;

        } else if (result.error) {
            this.error = 'Error loading engagement data. Please refresh.';
        }
    }

    get completedTasksLabel() {
        return `Completed Tasks: ${this.completedTaskCount}`;
    }

    get upcomingEventsLabel() {
        return `Upcoming Events: ${this.upcomingEventCount}`;
    }

    handleQuickFollowUp() {
        this.isLoading = true;

        createFollowUpTask({
            engagementId: this.recordId,
            engagementName: this.engagementName
        })
        .then(() => {
            this.dispatchEvent(new ShowToastEvent({
                title: 'Task Created!',
                message: 'Follow-up call scheduled for tomorrow.',
                variant: 'success'
            }));
            return refreshApex(this.wiredResult);
        })
        .catch(error => {
            this.dispatchEvent(new ShowToastEvent({
                title: 'Error creating task',
                message: error.body?.message ?? 'Unknown error',
                variant: 'error'
            }));
        })
        .finally(() => {
            this.isLoading = false;
        });
    }
}