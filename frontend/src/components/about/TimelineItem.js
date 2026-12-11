// src/components/about/TimelineItem.js
import React, { useState } from 'react';
import Icon from '../common/Icon';
import './TimelineItem.css';

const TYPE_ICONS = {
  ai: 'sparkle',
  operations: 'truck',
  healthcare: 'heart'
};

const TimelineItem = ({ job, isLast }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasAchievements = job.achievements && job.achievements.length > 0;
  const detailsId = `job-details-${job.id}`;

  return (
    <li className="timeline-item">
      <div className="timeline-marker" aria-hidden="true">
        <div className={`timeline-icon timeline-icon--${job.type}`}>
          <Icon name={TYPE_ICONS[job.type] || 'badge'} size={20} />
        </div>
        {!isLast && <div className="timeline-line"></div>}
      </div>

      <div className="timeline-content">
        <div className="timeline-header">
          <h3 className="job-title">{job.title}</h3>
          <span className="job-period">{job.period}</span>
        </div>

        <div className="job-company">{job.company}</div>

        <p className="job-description">{job.description}</p>

        {hasAchievements && (
          <>
            <button
              type="button"
              className="toggle-details"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-expanded={isExpanded}
              aria-controls={detailsId}
            >
              {isExpanded ? 'Hide details' : 'Show achievements'}
            </button>

            {isExpanded && (
              <div className="job-achievements" id={detailsId}>
                <ul>
                  {job.achievements.map((achievement) => (
                    <li key={achievement}>{achievement}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </li>
  );
};

export default TimelineItem;
